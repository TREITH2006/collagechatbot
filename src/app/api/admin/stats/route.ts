import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasGemini } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const dept = searchParams.get("department");
  const semester = Number(searchParams.get("semester"));

  const department = dept
    ? (db.prepare("SELECT id FROM departments WHERE code = ?").get(dept.toUpperCase()) as
        | { id: number }
        | undefined)
    : undefined;

  const scope = department && Number.isInteger(semester);

  const subjects = scope
    ? (db
        .prepare("SELECT COUNT(*) AS n FROM subjects WHERE department_id = ? AND semester = ?")
        .get(department!.id, semester) as { n: number }).n
    : (db.prepare("SELECT COUNT(*) AS n FROM subjects").get() as { n: number }).n;

  const slots = scope
    ? (db
        .prepare("SELECT COUNT(*) AS n FROM timetable WHERE department_id = ? AND semester = ?")
        .get(department!.id, semester) as { n: number }).n
    : (db.prepare("SELECT COUNT(*) AS n FROM timetable").get() as { n: number }).n;

  const announcements = (db.prepare("SELECT COUNT(*) AS n FROM announcements").get() as {
    n: number;
  }).n;
  const documents = (db.prepare("SELECT COUNT(*) AS n FROM documents").get() as { n: number }).n;
  const chunks = (db.prepare("SELECT COUNT(*) AS n FROM chunks").get() as { n: number }).n;

  return NextResponse.json({
    subjects,
    timetableSlots: slots,
    announcements,
    documents,
    chunks,
    aiEnabled: hasGemini,
  });
}
