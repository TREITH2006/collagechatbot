"use client";

import { useMemo, useState } from "react";
import { ChevronRight } from "./icons";

export type CalendarItem = {
  id: number;
  title: string;
  body: string | null;
  category: string;
  eventDate: string | null;
  location: string | null;
  department: string | null;
  semester: number | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const CATEGORY: Record<string, { dot: string; badge: string; label: string }> = {
  notice: { dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600", label: "Notice" },
  event: { dot: "bg-brand", badge: "bg-brand-soft text-brand", label: "Event" },
  sports: { dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700", label: "Sports" },
  cultural: { dot: "bg-amber-500", badge: "bg-amber-soft text-amber", label: "Cultural" },
  exam: { dot: "bg-red-500", badge: "bg-red-50 text-red-700", label: "Exam" },
  holiday: { dot: "bg-teal-500", badge: "bg-teal-50 text-teal-700", label: "Holiday" },
  deadline: { dot: "bg-orange-500", badge: "bg-amber-soft text-amber", label: "Deadline" },
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function keyOf(year: number, monthIndex: number, day: number) {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function todayKey() {
  const d = new Date();
  return keyOf(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatLongDate(key: string) {
  return new Date(`${key}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function CalendarView({
  items,
  title = "Academic calendar",
  subtitle = "Announcements are marked automatically on their scheduled dates.",
}: {
  items: CalendarItem[];
  title?: string;
  subtitle?: string;
}) {
  const now = new Date();
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(() => {
    const t = todayKey();
    return items.some((i) => i.eventDate === t) ? t : null;
  });

  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of items) {
      if (!item.eventDate) continue;
      if (!map.has(item.eventDate)) map.set(item.eventDate, []);
      map.get(item.eventDate)!.push(item);
    }
    return map;
  }, [items]);

  const cells = useMemo(() => {
    const first = new Date(year, monthIndex, 1);
    const offset = (first.getDay() + 6) % 7; // Monday-first
    const days = new Date(year, monthIndex + 1, 0).getDate();
    const out: (number | null)[] = Array(offset).fill(null);
    for (let d = 1; d <= days; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [year, monthIndex]);

  const monthLabel = month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const today = todayKey();
  const selectedItems = selected ? byDate.get(selected) ?? [] : [];

  const monthItems = useMemo(
    () =>
      items
        .filter((i) => i.eventDate?.startsWith(`${year}-${pad(monthIndex + 1)}`))
        .sort((a, b) => (a.eventDate ?? "").localeCompare(b.eventDate ?? "")),
    [items, year, monthIndex]
  );

  function changeMonth(delta: number) {
    setMonth(new Date(year, monthIndex + delta, 1));
    setSelected(null);
  }

  function goToday() {
    const d = new Date();
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelected(todayKey());
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <section className="card self-start p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => changeMonth(-1)}
              className="rounded-lg border border-line bg-white/60 p-1.5 text-muted transition hover:bg-white hover:text-ink"
              aria-label="Previous month"
            >
              <ChevronRight className="h-4 w-4 rotate-180" />
            </button>
            <span className="min-w-36 text-center text-sm font-medium">{monthLabel}</span>
            <button
              onClick={() => changeMonth(1)}
              className="rounded-lg border border-line bg-white/60 p-1.5 text-muted transition hover:bg-white hover:text-ink"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={goToday}
              className="ml-1 rounded-lg border border-line bg-white/60 px-2.5 py-1.5 text-xs text-muted transition hover:bg-white hover:text-ink"
            >
              Today
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={`blank-${i}`} className="h-11" />;
            const key = keyOf(year, monthIndex, day);
            const dayItems = byDate.get(key) ?? [];
            const isToday = key === today;
            const isSelected = key === selected;

            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                className={`relative flex h-11 flex-col items-center justify-center rounded-lg text-sm transition ${
                  isSelected
                    ? "bg-brand text-white shadow-sm"
                    : isToday
                      ? "bg-brand-soft text-brand ring-1 ring-brand/30"
                      : "text-ink hover:bg-white/80"
                }`}
              >
                <span className="leading-none">{day}</span>
                {dayItems.length > 0 && (
                  <span className="mt-1 flex items-center gap-0.5">
                    {dayItems.slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className={`h-1 w-1 rounded-full ${
                          isSelected
                            ? "bg-white/90"
                            : CATEGORY[item.category]?.dot ?? "bg-slate-400"
                        }`}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3">
          {Object.entries(CATEGORY).map(([key, c]) => (
            <span key={key} className="inline-flex items-center gap-1.5 text-[11px] text-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
              {c.label}
            </span>
          ))}
        </div>
      </section>

      <aside className="card flex flex-col self-start p-4 sm:p-5">
        <h3 className="text-sm font-semibold">
          {selected ? formatLongDate(selected) : "Select a date"}
        </h3>
        <p className="mt-0.5 text-[11px] text-muted">
          {selected
            ? `${selectedItems.length} item${selectedItems.length === 1 ? "" : "s"} scheduled`
            : `${monthItems.length} item${monthItems.length === 1 ? "" : "s"} this month`}
        </p>

        <div className="mt-3 flex flex-col gap-2.5">
          {selected ? (
            selectedItems.length === 0 ? (
              <p className="rounded-lg bg-white/50 px-3 py-6 text-center text-xs text-muted">
                No announcements are scheduled for this date.
              </p>
            ) : (
              selectedItems.map((item) => <ItemCard key={item.id} item={item} />)
            )
          ) : monthItems.length === 0 ? (
            <p className="rounded-lg bg-white/50 px-3 py-6 text-center text-xs text-muted">
              No announcements are scheduled for this month.
            </p>
          ) : (
            monthItems.map((item) => <ItemCard key={item.id} item={item} />)
          )}
        </div>
      </aside>
    </div>
  );
}

function ItemCard({ item }: { item: CalendarItem }) {
  const style = CATEGORY[item.category] ?? CATEGORY.notice;
  return (
    <div className="rounded-xl border border-line bg-white/60 p-3">
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${style.badge}`}>
          {style.label}
        </span>
        {item.eventDate && (
          <span className="text-[10px] text-muted">
            {new Date(`${item.eventDate}T00:00:00`).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[13px] font-medium leading-snug">{item.title}</p>
      {item.location && <p className="mt-0.5 text-[11px] text-muted">{item.location}</p>}
      {item.body && (
        <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-muted">{item.body}</p>
      )}
    </div>
  );
}
