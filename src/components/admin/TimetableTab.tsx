"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash } from "../icons";
import { EmptyState, Field, Modal, Spinner } from "./ui";

type Subject = { id: number; code: string; name: string; faculty: string | null; room: string | null };
type Slot = {
  id: number;
  day: number;
  period: number;
  startTime: string;
  endTime: string;
  label: string | null;
  room: string | null;
  note: string | null;
  subjectId: number | null;
  subjectCode: string | null;
  subjectName: string | null;
  faculty: string | null;
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const PERIODS = [
  { period: 1, start: "09:00", end: "09:50" },
  { period: 2, start: "09:50", end: "10:40" },
  { period: 3, start: "10:50", end: "11:40" },
  { period: 4, start: "11:40", end: "12:30" },
  { period: 5, start: "13:10", end: "14:00" },
  { period: 6, start: "14:00", end: "15:00" },
  { period: 7, start: "15:00", end: "15:40" },
];

type FormState = {
  day: number;
  period: number;
  subjectId: number | "";
  customLabel: string;
  room: string;
  note: string;
};

const emptyForm: FormState = {
  day: 1,
  period: 1,
  subjectId: "",
  customLabel: "",
  room: "",
  note: "",
};

export default function TimetableTab({
  department,
  departmentId,
  semester,
}: {
  department: string;
  departmentId: number;
  semester: number;
}) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Slot | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, tRes] = await Promise.all([
        fetch(`/api/admin/subjects?department=${encodeURIComponent(department)}&semester=${semester}`),
        fetch(`/api/admin/timetable?department=${encodeURIComponent(department)}&semester=${semester}`),
      ]);
      const sData = await sRes.json();
      const tData = await tRes.json();
      setSubjects(sData.subjects || []);
      setSlots(tData.slots || []);
    } catch {
      setError("Could not load timetable");
    } finally {
      setLoading(false);
    }
  }, [department, semester]);

  useEffect(() => {
    load();
  }, [load]);

  const grouped = useMemo(() => {
    const map = new Map<number, Slot[]>();
    for (const s of slots) {
      if (!map.has(s.day)) map.set(s.day, []);
      map.get(s.day)!.push(s);
    }
    for (const arr of map.values()) arr.sort((a, b) => a.period - b.period);
    return map;
  }, [slots]);

  function openAdd() {
    setEditing(null);
    setForm({
      ...emptyForm,
      subjectId: subjects[0]?.id ?? "",
      room: subjects[0]?.room ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(slot: Slot) {
    setEditing(slot);
    setForm({
      day: slot.day,
      period: slot.period,
      subjectId: slot.subjectId ?? "",
      customLabel: slot.label ?? "",
      room: slot.room ?? "",
      note: slot.note ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  function onPeriodChange(period: number) {
    setForm((f) => ({ ...f, period }));
  }

  async function save() {
    if (!form.subjectId && !form.customLabel.trim()) {
      setError("Choose a subject or enter an activity name");
      return;
    }
    const preset = PERIODS.find((p) => p.period === form.period)!;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        departmentId,
        semester,
        subjectId: form.subjectId || null,
        label: form.subjectId ? "" : form.customLabel.trim(),
        day: form.day,
        period: form.period,
        startTime: preset.start,
        endTime: preset.end,
        room: form.room,
        note: form.note,
      };
      const res = await fetch(
        editing ? `/api/admin/timetable/${editing.id}` : "/api/admin/timetable",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Save failed");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function remove(slot: Slot) {
    const title = slot.subjectName ?? slot.label ?? "this period";
    if (!confirm(`Remove ${title} (Period ${slot.period}, ${DAYS[slot.day]})?`)) return;
    await fetch(`/api/admin/timetable/${slot.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <p className="text-sm text-muted">
          {department} · Semester {semester} · {slots.length} period
          {slots.length === 1 ? "" : "s"}
        </p>
        <button onClick={openAdd} className="btn btn-primary ml-auto" disabled={!subjects.length}>
          <Plus className="h-4 w-4" /> Add period
        </button>
      </div>

      {error && !modalOpen && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-muted">
          <Spinner /> Loading timetable…
        </div>
      ) : slots.length === 0 ? (
        <EmptyState
          title="No periods yet"
          hint="Add the first period for this semester."
          action={
            <button onClick={openAdd} className="btn btn-primary" disabled={!subjects.length}>
              <Plus className="h-4 w-4" /> Add period
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {[1, 2, 3, 4, 5, 6].map((day) => {
            const daySlots = grouped.get(day);
            if (!daySlots?.length) return null;
            return (
              <section key={day} className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-line bg-white/40 px-4 py-2.5">
                  <h3 className="text-sm font-semibold">{DAYS[day]}</h3>
                  <span className="text-[11px] text-muted">
                    {daySlots.length} period{daySlots.length === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="divide-y divide-line">
                  {daySlots.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/40"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-soft text-[11px] font-semibold text-brand">
                        {s.period}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {s.subjectName ?? s.label}
                          {s.subjectCode && (
                            <span className="font-normal text-muted"> ({s.subjectCode})</span>
                          )}
                        </p>
                        <p className="truncate text-[11px] text-muted">
                          {s.startTime}–{s.endTime}
                          {s.faculty ? ` · ${s.faculty}` : ""}
                          {s.room ? ` · Room ${s.room}` : ""}
                          {s.note ? ` · ${s.note}` : ""}
                        </p>
                      </div>
                      <button
                        onClick={() => openEdit(s)}
                        className="rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-paper hover:text-ink"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => remove(s)}
                        className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-danger"
                        aria-label="Delete"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit period" : "Add period"}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn btn-ghost">
              Cancel
            </button>
            <button onClick={save} disabled={saving} className="btn btn-primary">
              {saving ? <Spinner /> : null}
              {editing ? "Save changes" : "Add period"}
            </button>
          </>
        }
      >
        {error && modalOpen && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Day">
            <select
              className="input"
              value={form.day}
              onChange={(e) => setForm((f) => ({ ...f, day: Number(e.target.value) }))}
            >
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {DAYS[d]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Period">
            <select
              className="input"
              value={form.period}
              onChange={(e) => onPeriodChange(Number(e.target.value))}
            >
              {PERIODS.map((p) => (
                <option key={p.period} value={p.period}>
                  Period {p.period} ({p.start}–{p.end})
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Subject or activity">
          <select
            className="input"
            value={form.subjectId}
            onChange={(e) => {
              const value = e.target.value;
              const id = value ? Number(value) : "";
              const subject = subjects.find((s) => s.id === id);
              setForm((f) => ({ ...f, subjectId: id, room: subject?.room ?? f.room }));
            }}
          >
            <option value="">Custom activity (Library, Sports, Mini Project…)</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </Field>
        {!form.subjectId && (
          <Field label="Activity name">
            <input
              className="input"
              value={form.customLabel}
              onChange={(e) => setForm((f) => ({ ...f, customLabel: e.target.value }))}
              placeholder="Library"
            />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Room">
            <input
              className="input"
              value={form.room}
              onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
              placeholder="C-301"
            />
          </Field>
          <Field label="Note (optional)">
            <input
              className="input"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Bring lab manual"
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
