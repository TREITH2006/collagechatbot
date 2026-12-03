import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const dept = searchParams.get("department");
  const semester = Number(searchParams.get("semester"));

  if (!dept || !Number.isInteger(semester)) {
    return NextResponse.json({ error: "department and semester are required" }, { status: 400 });
  }

  const rows = db
    .prepare(
      `SELECT t.id, t.day, t.period, t.start_time AS startTime, t.end_time AS endTime,
              t.label, COALESCE(t.room, s.room) AS room, t.note,
              s.id AS subjectId, s.code AS subjectCode, s.name AS subjectName, s.faculty,
              d.code AS department, t.semester
       FROM timetable t
       LEFT JOIN subjects s ON s.id = t.subject_id
       JOIN departments d ON d.id = t.department_id
       WHERE d.code = ? AND t.semester = ?
       ORDER BY t.day, t.period`
    )
    .all(dept.toUpperCase(), semester);

  return NextResponse.json({ slots: rows });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    departmentId?: number;
    semester?: number;
    subjectId?: number | null;
    label?: string;
    day?: number;
    period?: number;
    startTime?: string;
    endTime?: string;
    room?: string;
    note?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { departmentId, semester, day, period, startTime, endTime } = body;
  if (
    !departmentId ||
    !semester ||
    day === undefined ||
    period === undefined ||
    !startTime ||
    !endTime
  ) {
    return NextResponse.json(
      { error: "departmentId, semester, day, period, startTime and endTime are required" },
      { status: 400 }
    );
  }
  if (!body.subjectId && !body.label?.trim()) {
    return NextResponse.json(
      { error: "Choose a subject or enter an activity label" },
      { status: 400 }
    );
  }

  const result = db
    .prepare(
      `INSERT INTO timetable (department_id, semester, subject_id, label, day, period, start_time, end_time, room, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      departmentId,
      semester,
      body.subjectId ?? null,
      body.subjectId ? null : body.label?.trim() || null,
      day,
      period,
      startTime,
      endTime,
      body.room?.trim() || null,
      body.note?.trim() || null
    );

  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}
