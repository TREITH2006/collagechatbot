import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const announcementId = Number(id);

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

  const existing = db.prepare("SELECT * FROM announcements WHERE id = ?").get(announcementId) as
    | {
        title: string;
        body: string | null;
        category: string;
        event_date: string | null;
        location: string | null;
        department_id: number | null;
        semester: number | null;
      }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Announcement not found" }, { status: 404 });
  }

  const departmentId =
    body.departmentId === undefined ? existing.department_id : body.departmentId;
  const semester = departmentId
    ? body.semester === undefined
      ? existing.semester
      : body.semester
    : null;

  db.prepare(
    `UPDATE announcements SET department_id = ?, semester = ?, title = ?, body = ?,
       category = ?, event_date = ?, location = ? WHERE id = ?`
  ).run(
    departmentId,
    semester,
    body.title?.trim() || existing.title,
    body.body === undefined ? existing.body : body.body.trim() || null,
    body.category || existing.category,
    body.eventDate === undefined ? existing.event_date : body.eventDate || null,
    body.location === undefined ? existing.location : body.location.trim() || null,
    announcementId
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  db.prepare("DELETE FROM announcements WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
