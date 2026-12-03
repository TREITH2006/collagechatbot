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
  const subjectId = Number(id);

  let body: {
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

  const existing = db.prepare("SELECT * FROM subjects WHERE id = ?").get(subjectId) as
    | { code: string; name: string; faculty: string | null; room: string | null }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 });
  }

  db.prepare("UPDATE subjects SET code = ?, name = ?, faculty = ?, room = ? WHERE id = ?").run(
    body.code?.trim() || existing.code,
    body.name?.trim() || existing.name,
    body.faculty === undefined ? existing.faculty : body.faculty.trim() || null,
    body.room === undefined ? existing.room : body.room.trim() || null,
    subjectId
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
  const subjectId = Number(id);

  // Remove the subject's timetable periods first so no empty slots remain.
  db.transaction(() => {
    db.prepare("DELETE FROM timetable WHERE subject_id = ?").run(subjectId);
    db.prepare("DELETE FROM subjects WHERE id = ?").run(subjectId);
  })();

  return NextResponse.json({ ok: true });
}
