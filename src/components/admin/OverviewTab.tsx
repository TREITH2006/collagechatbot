"use client";

import { useEffect, useState } from "react";
import { BookOpen, FileText, Megaphone, Sparkles, Users } from "../icons";
import { Badge } from "./ui";

type Stats = {
  subjects: number;
  timetableSlots: number;
  announcements: number;
  documents: number;
  chunks: number;
  aiEnabled: boolean;
};

export default function OverviewTab({
  department,
  semester,
  onNavigate,
}: {
  department: string;
  semester: number;
  onNavigate: (tab: "subjects" | "timetable" | "announcements" | "files") => void;
}) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    setStats(null);
    fetch(`/api/admin/stats?department=${encodeURIComponent(department)}&semester=${semester}`)
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
  }, [department, semester]);

  const cards = [
    { label: "Subjects", value: stats?.subjects, tab: "subjects" as const, icon: Users },
    { label: "Timetable slots", value: stats?.timetableSlots, tab: "timetable" as const, icon: BookOpen },
    { label: "Announcements", value: stats?.announcements, tab: "announcements" as const, icon: Megaphone },
    { label: "Files", value: stats?.documents, tab: "files" as const, icon: FileText },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div
        className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
          stats && !stats.aiEnabled ? "border-amber/40 bg-amber-soft/40" : ""
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {stats?.aiEnabled ? "AI is live" : "Running in offline mode"}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {stats?.aiEnabled
                ? `Gemini answers ${department} Semester ${semester} questions from this data and uploaded files.`
                : "Add GEMINI_API_KEY to .env.local to enable conversational answers. Timetable answers still work."}
            </p>
          </div>
        </div>
        <Badge tone={stats?.aiEnabled ? "green" : "amber"}>
          {stats?.aiEnabled ? "Gemini connected" : "No API key"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              onClick={() => onNavigate(c.tab)}
              className="card pressable p-4 text-left transition hover:border-brand/40 hover:shadow-sm"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{c.value ?? "—"}</p>
              <p className="mt-0.5 text-xs text-muted">{c.label}</p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => onNavigate("subjects")}
          className="card pressable flex items-center gap-3 p-4 text-left transition hover:border-brand/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Users className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium">Add a subject</span>
            <span className="block text-xs text-muted">Code, name and teacher</span>
          </span>
        </button>
        <button
          onClick={() => onNavigate("timetable")}
          className="card pressable flex items-center gap-3 p-4 text-left transition hover:border-brand/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium">Edit timetable</span>
            <span className="block text-xs text-muted">Periods, rooms and activities</span>
          </span>
        </button>
        <button
          onClick={() => onNavigate("announcements")}
          className="card pressable flex items-center gap-3 p-4 text-left transition hover:border-brand/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-soft text-amber">
            <Megaphone className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium">Post an announcement</span>
            <span className="block text-xs text-muted">Events, exams and deadlines</span>
          </span>
        </button>
        <button
          onClick={() => onNavigate("files")}
          className="card pressable flex items-center gap-3 p-4 text-left transition hover:border-brand/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper text-ink">
            <FileText className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium">Upload a file</span>
            <span className="block text-xs text-muted">PDFs, photos and documents</span>
          </span>
        </button>
      </div>
    </div>
  );
}
