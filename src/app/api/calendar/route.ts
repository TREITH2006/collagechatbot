import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getDepartment } from "@/lib/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("department");
  const semesterRaw = searchParams.get("semester");
  const semester = semesterRaw ? Number(semesterRaw) : null;

  let departmentId: number | null = null;
  if (code) {
    const dept = getDepartment(code);
    if (!dept) {
      return NextResponse.json({ error: "Unknown department" }, { status: 404 });
    }
    departmentId = dept.id;
  }

  const rows = db
    .prepare(
      `SELECT a.id, a.title, a.body, a.category, a.event_date AS eventDate,
              a.location, a.semester, a.department_id AS departmentId,
              d.code AS department
       FROM announcements a
       LEFT JOIN departments d ON d.id = a.department_id
       WHERE a.event_date IS NOT NULL
         AND (? IS NULL OR a.department_id IS NULL OR a.department_id = ?)
         AND (? IS NULL OR a.semester IS NULL OR a.semester = ?)
       ORDER BY a.event_date ASC`
    )
    .all(departmentId, departmentId, semester, semester);

  return NextResponse.json({ announcements: rows });
}
