import type { DocumentReference } from "firebase-admin/firestore";
import { adminAuth, adminDb, errorResponse, requireUser } from "@/lib/server/firebase-admin";
import { bucket } from "@/lib/server/storage";

/* "Download my data": everything the platform keeps about the student, as one JSON file. */

async function dump(ref: DocumentReference): Promise<Record<string, unknown>> {
  const snap = await ref.get();
  const out: Record<string, unknown> = { data: snap.data() ?? null };
  const cols = await ref.listCollections();
  for (const col of cols) {
    const docs = await col.get();
    const items: Record<string, unknown> = {};
    for (const d of docs.docs) items[d.id] = await dump(d.ref);
    out[col.id] = items;
  }
  return out;
}

/** A download link, good for 24 hours, for each uploaded file that is still in storage. */
async function fileLinks(uid: string): Promise<{ name: string; url: string }[]> {
  const files = await adminDb().collection(`users/${uid}/files`).get();
  const items = files.docs
    .map((d) => ({ name: String(d.data().name ?? d.id), path: String(d.data().path ?? "") }))
    .filter((f) => f.path.startsWith(`users/${uid}/`));
  if (!items.length) return [];
  try {
    const { data } = await bucket().createSignedUrls(items.map((f) => f.path), 24 * 3600);
    return (data ?? []).flatMap((d, i) => (d.signedUrl ? [{ name: items[i]!.name, url: d.signedUrl }] : []));
  } catch {
    return []; // storage down: the rest of the export still matters
  }
}

export async function POST(req: Request) {
  try {
    const uid = await requireUser(req);
    const user = await adminAuth().getUser(uid);
    const body = {
      exportedAt: new Date().toISOString(),
      account: { uid, email: user.email, createdAt: user.metadata.creationTime, lastSignIn: user.metadata.lastSignInTime },
      data: await dump(adminDb().doc(`users/${uid}`)),
      files: await fileLinks(uid),
      note: "Each link under files downloads one of your uploaded files, and works for 24 hours from exportedAt.",
    };
    return new Response(JSON.stringify(body, null, 2), {
      headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="my-data.json"` },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
