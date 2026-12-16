import type { DocumentReference } from "firebase-admin/firestore";
import { adminAuth, adminDb, errorResponse, requireUser } from "@/lib/server/firebase-admin";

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

export async function POST(req: Request) {
  try {
    const uid = await requireUser(req);
    const user = await adminAuth().getUser(uid);
    const body = {
      exportedAt: new Date().toISOString(),
      account: { uid, email: user.email, createdAt: user.metadata.creationTime, lastSignIn: user.metadata.lastSignInTime },
      data: await dump(adminDb().doc(`users/${uid}`)),
      note: "Uploaded files themselves are not included; their names and details are under data.files.",
    };
    return new Response(JSON.stringify(body, null, 2), {
      headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="my-data.json"` },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
