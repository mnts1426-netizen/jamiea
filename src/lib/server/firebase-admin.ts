import "server-only";
import { cert, getApps, initializeApp, applicationDefault, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { effectivePlan, type PlanId, type Quota } from "@/lib/limits";

function adminApp(): App {
  if (getApps().length) return getApps()[0]!;
  // FIREBASE_SERVICE_ACCOUNT holds the service-account JSON, as is or base64 encoded (for hosting).
  // On your own computer, GOOGLE_APPLICATION_CREDENTIALS can point to the downloaded JSON file instead.
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  const json = raw ? (raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8")) : "";
  const credential = json ? cert(JSON.parse(json)) : applicationDefault();
  return initializeApp({ credential });
}

export const adminAuth = () => getAuth(adminApp());
export const adminDb = () => getFirestore(adminApp());

export class HttpError extends Error {
  /** data, when given, is sent back as JSON so the page can explain the error (e.g. when a limit resets). */
  constructor(public status: number, message: string, public data?: Record<string, unknown>) {
    super(message);
  }
}

/** Checks the caller's sign-in token only (any account status), for the student's own account actions.
    A token from a device that was signed out ("sign out of the other devices") is refused here too, since
    these actions include deleting the account and downloading all its data. */
export async function requireUser(req: Request): Promise<string> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "missing token");
  try {
    return (await adminAuth().verifyIdToken(token, true)).uid;
  } catch {
    throw new HttpError(401, "invalid token");
  }
}

/** Checks that the caller is the platform's owner (role "admin"). */
export async function requireAdmin(req: Request): Promise<string> {
  const uid = await requireUser(req);
  if ((await adminDb().doc(`users/${uid}`).get()).data()?.role !== "admin") throw new HttpError(403, "owner only");
  return uid;
}

/** Checks that the caller is the owner or one of the moderators the owner added. */
export async function requireStaff(req: Request): Promise<{ uid: string; role: "admin" | "moderator" }> {
  const uid = await requireUser(req);
  const role = (await adminDb().doc(`users/${uid}`).get()).data()?.role;
  if (role !== "admin" && role !== "moderator") throw new HttpError(403, "staff only");
  return { uid, role };
}

/** What every AI route needs to know about the student. */
export type Student = { uid: string; plan: PlanId; createdAt?: number; quota?: Quota };

/** Checks the caller's sign-in token and that the owner has activated their account. */
export async function requireStudent(req: Request): Promise<Student> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "missing token");
  let uid: string;
  let authTime: number;
  try {
    const decoded = await adminAuth().verifyIdToken(token);
    uid = decoded.uid;
    authTime = decoded.auth_time * 1000;
  } catch {
    throw new HttpError(401, "invalid token");
  }
  const profile = (await adminDb().doc(`users/${uid}`).get()).data();
  if (profile?.status !== "approved") throw new HttpError(403, "account not active");
  // Signed out from the main device: sign-ins older than that are no longer accepted.
  if (typeof profile.signOutAt === "number" && authTime < profile.signOutAt - 1000) throw new HttpError(401, "signed out");
  const created = profile.createdAt as { toMillis?: () => number } | undefined;
  // A plan or trial that has ended counts as free; the student keeps all their data.
  return { uid, plan: effectivePlan(profile.plan, profile.planUntil), createdAt: created?.toMillis?.(), quota: profile.quota as Quota | undefined };
}

/** True only for a storage path directly inside the student's own folder: users/{uid}/{one name}.
    The path comes from a file entry the student's browser can write, so a name with a slash or "..",
    which could point into another student's folder, is refused. */
export function isOwnPath(uid: string, path: unknown): path is string {
  if (typeof path !== "string" || !uid) return false;
  const prefix = `users/${uid}/`;
  if (!path.startsWith(prefix)) return false;
  const name = path.slice(prefix.length);
  return name.length > 0 && name !== "." && name !== ".." && !/[\\/]/.test(name);
}

/** Reads a file the student uploaded, only from inside their own folder. */
export async function readOwnFile(uid: string, fileId: string) {
  const snap = await adminDb().doc(`users/${uid}/files/${fileId}`).get();
  const meta = snap.data();
  if (!meta) throw new HttpError(404, "file not found");
  // A web page or video added as a source keeps its text in Firestore, not in storage.
  if (meta.url || meta.source || meta.device) {
    const text = (await adminDb().doc(`users/${uid}/fileText/${fileId}`).get()).data()?.text;
    if (typeof text !== "string") throw new HttpError(404, "file not found");
    return { meta, data: Buffer.from(`${meta.name}\n${meta.url ?? ""}\n\n${text}`, "utf8").toString("base64"), contentType: "text/plain" };
  }
  const path = String(meta.path);
  if (!isOwnPath(uid, path)) throw new HttpError(403, "forbidden");
  const { downloadFile } = await import("./storage");
  const buf = await downloadFile(path);
  const contentType = String(meta.contentType);
  // Word and PowerPoint files are turned into their text, which the AI reads like any other material.
  const { officeText } = await import("./office");
  const text = await officeText(contentType, buf);
  if (text !== null) return { meta, data: Buffer.from(text, "utf8").toString("base64"), contentType: "text/plain" };
  return { meta, data: buf.toString("base64"), contentType };
}

export function errorResponse(e: unknown): Response {
  if (e instanceof HttpError && e.data) return Response.json({ error: e.message, ...e.data }, { status: e.status });
  if (e instanceof HttpError) return new Response(e.message, { status: e.status });
  console.error(e);
  return new Response("server error", { status: 500 });
}
