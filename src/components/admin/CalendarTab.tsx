"use client";

import { useEffect, useState } from "react";
import CalendarView, { type CalendarItem } from "../CalendarView";
import { Spinner } from "./ui";

export default function CalendarTab({
  department,
  semester,
}: {
  department: string;
  semester: number;
}) {
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/announcements")
      .then((r) => r.json())
      .then((data: { announcements?: CalendarItem[] }) => {
        const all = data.announcements || [];
        setItems(
          all.filter(
            (a) =>
              !a.department ||
              (a.department === department && (!a.semester || a.semester === semester))
          )
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [department, semester]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-muted">
        <Spinner /> Loading calendar…
      </div>
    );
  }

  return (
    <CalendarView
      items={items}
      title="Announcement calendar"
      subtitle={`${department} · Semester ${semester} · every dated announcement appears here automatically.`}
    />
  );
}
