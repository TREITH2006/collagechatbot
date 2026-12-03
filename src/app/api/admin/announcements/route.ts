import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rows = db
    .prepare(
      `SELECT a.id, a.title, a.body, a.category, a.event_date AS eventDate,
              a.location, a.semester, a.department_id AS departmentId,
              d.code AS department, a.created_at AS createdAt
       FROM announcements a
       LEFT JOIN departments d ON d.id = a.department_id
       ORDER BY COALESCE(a.event_date, a.created_at) ASC`
    )
    .all();
  return NextResponse.json({ announcements: rows });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    title?: string;
    body?: string;
    category?: string;
    eventDate?: string;
    location?: string;
    departmentId?: number | null;
    semester?: number | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body.title?.trim() || !body.category) {
    return NextResponse.json({ error: "title and category are required" }, { status: 400 });
  }

  const result = db
    .prepare(
      `INSERT INTO announcements (department_id, semester, title, body, category, event_date, location, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      body.departmentId ?? null,
      body.departmentId ? body.semester ?? null : null,
      body.title.trim(),
      body.body?.trim() || null,
      body.category,
      body.eventDate || null,
      body.location?.trim() || null,
      new Date().toISOString()
    );

  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}
