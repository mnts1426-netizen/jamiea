import { connection } from "next/server";
import { AggregateField, Timestamp } from "firebase-admin/firestore";
import { adminDb, errorResponse, requireAdmin } from "@/lib/server/firebase-admin";
import { usageDay } from "@/lib/limits";

/* How close the site is to the free plans' limits: AI requests per day, students, and stored files. */

export async function GET(req: Request) {
  await connection(); // per request, never prerendered
  try {
    await requireAdmin(req);
    const db = adminDb();
    const days = Array.from({ length: 7 }, (_, i) => usageDay(new Date(Date.now() - i * 86_400_000)));
    const startOfDay = new Date(`${days[0]}T00:00:00Z`);
    const [stats, users, newToday, files] = await Promise.all([
      db.getAll(...days.map((d) => db.doc(`stats/${d}`))),
      db.collection("users").count().get(),
      db.collection("users").where("createdAt", ">=", Timestamp.fromDate(startOfDay)).count().get(),
      db.collectionGroup("files").aggregate({ bytes: AggregateField.sum("size"), count: AggregateField.count() }).get(),
    ]);
    return Response.json({
      days: stats.map((s, i) => ({
        day: days[i],
        ai: Number(s.data()?.ai ?? 0),
        aiCached: Number(s.data()?.aiCached ?? 0),
        aiBusy: Number(s.data()?.aiBusy ?? 0),
      })),
      students: users.data().count,
      newToday: newToday.data().count,
      storageBytes: Number(files.data().bytes ?? 0),
      files: files.data().count,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
