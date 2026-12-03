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
  const slotId = Number(id);

  let body: {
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

  const existing = db.prepare("SELECT * FROM timetable WHERE id = ?").get(slotId) as
    | {
        subject_id: number | null;
        label: string | null;
        day: number;
        period: number;
        start_time: string;
        end_time: string;
        room: string | null;
        note: string | null;
      }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }

  const subjectId =
    body.subjectId === undefined ? existing.subject_id : body.subjectId;
  const label = subjectId ? null : body.label?.trim() || existing.label;

  db.prepare(
    `UPDATE timetable SET subject_id = ?, label = ?, day = ?, period = ?,
       start_time = ?, end_time = ?, room = ?, note = ? WHERE id = ?`
  ).run(
    subjectId,
    label,
    body.day ?? existing.day,
    body.period ?? existing.period,
    body.startTime ?? existing.start_time,
    body.endTime ?? existing.end_time,
    body.room === undefined ? existing.room : body.room.trim() || null,
    body.note === undefined ? existing.note : body.note.trim() || null,
    slotId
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
  db.prepare("DELETE FROM timetable WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
