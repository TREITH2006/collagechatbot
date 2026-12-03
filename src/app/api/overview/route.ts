import { NextResponse } from "next/server";
import {
  buildStructuredContext,
  formatDate,
  formatTime,
  getDepartment,
} from "@/lib/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("department") || "";
  const semester = Number(searchParams.get("semester"));

  const dept = getDepartment(code);
  if (!dept) {
    return NextResponse.json({ error: "Unknown department" }, { status: 404 });
  }
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    return NextResponse.json({ error: "Semester must be between 1 and 8" }, { status: 400 });
  }

  const ctx = buildStructuredContext(dept, semester);

  return NextResponse.json({
    department: ctx.department,
    semester: ctx.semester,
    today: {
      dayName: ctx.now.toLocaleDateString("en-IN", { weekday: "long" }),
      date: ctx.now.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      classes: ctx.todayClasses.map((c) => ({
        period: c.period,
        time: `${formatTime(c.start)} – ${formatTime(c.end)}`,
        title: c.title,
        code: c.code,
        faculty: c.faculty,
        room: c.room,
        isActivity: c.isActivity,
      })),
    },
    events: ctx.events.slice(0, 4).map((e) => ({
      title: e.title,
      category: e.category,
      when: formatDate(e.event_date),
      location: e.location,
      department: e.department,
    })),
    calendar: ctx.calendar.slice(0, 4).map((c) => ({
      date: formatDate(c.event_date),
      title: c.title,
      type: c.category,
    })),
  });
}
