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
      `SELECT s.id, s.code, s.name, s.faculty, s.room, s.semester, d.code AS department
       FROM subjects s JOIN departments d ON d.id = s.department_id
       WHERE d.code = ? AND s.semester = ?
       ORDER BY s.code`
    )
    .all(dept.toUpperCase(), semester);

  return NextResponse.json({ subjects: rows });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    departmentId?: number;
    semester?: number;
    code?: string;
    name?: string;
    faculty?: string;
    room?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body.departmentId || !body.semester || !body.code?.trim() || !body.name?.trim()) {
    return NextResponse.json(
      { error: "departmentId, semester, code and name are required" },
      { status: 400 }
    );
  }

  const result = db
    .prepare(
      "INSERT INTO subjects (department_id, semester, code, name, faculty, room) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(
      body.departmentId,
      body.semester,
      body.code.trim(),
      body.name.trim(),
      body.faculty?.trim() || null,
      body.room?.trim() || null
    );

  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}
