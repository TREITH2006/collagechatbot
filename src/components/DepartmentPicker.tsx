"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight } from "./icons";
import { Logo } from "./Logo";
import type { CalendarItem } from "./CalendarView";

export type Department = { id: number; code: string; name: string };

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const CATEGORY_LABEL: Record<string, string> = {
  notice: "Notice",
  event: "Event",
  sports: "Sports",
  cultural: "Cultural",
  exam: "Examination",
  holiday: "Holiday",
  deadline: "Deadline",
};

function formatShortDate(date: string | null) {
  if (!date) return "";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export default function DepartmentPicker({
  departments,
  collegeName,
  onSelect,
  onCancel,
}: {
  departments: Department[];
  collegeName: string;
  onSelect: (dept: Department, semester: number) => void;
  onCancel?: () => void;
}) {
  const [dept, setDept] = useState<Department | null>(null);
  const [semester, setSemester] = useState<number | null>(null);
  const [upcoming, setUpcoming] = useState<CalendarItem[]>([]);

  useEffect(() => {
    fetch("/api/calendar")
      .then((r) => r.json())
      .then((data: { announcements?: CalendarItem[] }) => {
        const today = new Date().toISOString().slice(0, 10);
        const list = (data.announcements || []).filter(
          (a) => !a.department && a.eventDate && a.eventDate >= today
        );
        setUpcoming(list.slice(0, 4));
      })
      .catch(() => {});
  }, []);

  /* ── Step 2: semester ── */
  if (dept) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-5 py-12">
        <button
          onClick={() => {
            setDept(null);
            setSemester(null);
          }}
          className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Choose another department
        </button>

        <div className="animate-fade-up">
          <Logo size={52} className="mb-5" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">
            {dept.code}
          </p>
          <h1 className="mt-1.5 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
            {dept.name}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Select the semester you are currently enrolled in.
          </p>

          <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {SEMESTERS.map((s) => (
              <button
                key={s}
                onClick={() => setSemester(s)}
                className={`pressable rounded-xl border py-3 text-sm font-semibold transition ${
                  semester === s
                    ? "border-brand bg-brand text-white shadow-sm"
                    : "border-line bg-white/60 text-ink hover:border-brand/40 hover:bg-white"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <button
            onClick={() => semester && onSelect(dept, semester)}
            disabled={!semester}
            className="btn btn-primary mt-6 w-full sm:w-auto"
          >
            Continue to assistant
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const words = collegeName.split(" ");
  const lead = words.slice(0, Math.max(1, words.length - 3)).join(" ");
  const tail = words.slice(Math.max(1, words.length - 3)).join(" ");

  /* ── Step 1: department ── */
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-center px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <Logo size={40} />
        <div className="flex items-center gap-4">
          {onCancel && (
            <button
              onClick={onCancel}
              className="text-xs text-muted transition hover:text-ink"
            >
              Return to assistant
            </button>
          )}
          <a
            href="/admin"
            className="rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-xs font-medium text-muted backdrop-blur transition hover:border-brand/40 hover:text-ink"
          >
            Administrator
          </a>
        </div>
      </div>

      <div className="grid items-start gap-12 lg:grid-cols-[1.08fr_0.92fr]">
        {/* Left: identity + departments */}
        <div className="animate-fade-up">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Official campus information assistant
          </div>

          <h1 className="font-display text-[2.6rem] leading-[1.04] tracking-tight text-ink sm:text-[3.6rem] lg:text-[4.2rem]">
            {lead}
            <br />
            <span className="text-shimmer">{tail}</span>
          </h1>

          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
            Select your department and semester to access your timetable,
            announcements, events and academic calendar.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {departments.map((d, i) => (
              <button
                key={d.code}
                onClick={() => setDept(d)}
                className="group card pressable animate-fade-up flex items-center gap-3.5 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_12px_32px_-20px_rgba(47,107,255,0.6)]"
                style={{ animationDelay: `${80 + i * 45}ms` }}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-display text-[13px] font-semibold text-brand">
                  {d.code.slice(0, 2)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{d.code}</span>
                  <span className="block text-xs leading-snug text-muted">{d.name}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
              </button>
            ))}
          </div>

          <p className="mt-6 text-xs text-muted">
            No account is required. Your selection is stored on this device only.
          </p>
        </div>

        {/* Right: upcoming + facts */}
        <aside className="animate-fade-up" style={{ animationDelay: "140ms" }}>
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Upcoming at BCET</h2>
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                College-wide
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {upcoming.length === 0 ? (
                <p className="rounded-lg bg-white/50 px-3 py-6 text-center text-xs text-muted">
                  No college-wide announcements are scheduled at present.
                </p>
              ) : (
                upcoming.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="flex w-11 shrink-0 flex-col items-center rounded-lg border border-line bg-white/70 py-1.5">
                      <span className="text-[10px] uppercase text-muted">
                        {item.eventDate
                          ? new Date(`${item.eventDate}T00:00:00`).toLocaleDateString("en-IN", {
                              month: "short",
                            })
                          : ""}
                      </span>
                      <span className="text-sm font-semibold leading-none">
                        {item.eventDate
                          ? new Date(`${item.eventDate}T00:00:00`).getDate()
                          : ""}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium leading-snug">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {CATEGORY_LABEL[item.category] ?? item.category}
                        {item.location ? ` · ${item.location}` : ""}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="card p-3 text-center">
              <p className="text-lg font-semibold tabular-nums">{departments.length}</p>
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Departments</p>
            </div>
            <div className="card p-3 text-center">
              <p className="text-lg font-semibold tabular-nums">2000</p>
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Established</p>
            </div>
            <div className="card p-3 text-center">
              <p className="text-lg font-semibold">VTU</p>
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Affiliated</p>
            </div>
          </div>

          <div className="card mt-3 p-4">
            <p className="text-[11px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">Note:</span> Responses are generated
              from official college records. Please confirm critical details with the
              department office.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
