"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash } from "../icons";
import { Badge, EmptyState, Field, Modal, Spinner } from "./ui";

type Announcement = {
  id: number;
  title: string;
  body: string | null;
  category: string;
  eventDate: string | null;
  location: string | null;
  semester: number | null;
  departmentId: number | null;
  department: string | null;
};

const CATEGORIES = [
  { value: "notice", label: "Notice" },
  { value: "event", label: "Event" },
  { value: "sports", label: "Sports" },
  { value: "cultural", label: "Cultural" },
  { value: "exam", label: "Exam" },
  { value: "holiday", label: "Holiday" },
  { value: "deadline", label: "Deadline" },
];

const TONE: Record<string, "brand" | "green" | "amber" | "red" | "neutral"> = {
  notice: "neutral",
  event: "brand",
  sports: "green",
  cultural: "amber",
  exam: "red",
  holiday: "green",
  deadline: "amber",
};

type Scope = "college" | "department" | "semester";

type FormState = {
  title: string;
  category: string;
  eventDate: string;
  location: string;
  body: string;
  scope: Scope;
};

const emptyForm: FormState = {
  title: "",
  category: "notice",
  eventDate: "",
  location: "",
  body: "",
  scope: "semester",
};

function formatDate(date: string | null): string {
  if (!date) return "No date";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AnnouncementsTab({
  department,
  departmentId,
  semester,
}: {
  department: string;
  departmentId: number;
  semester: number;
}) {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/announcements");
      const data = await res.json();
      setItems(data.announcements || []);
    } catch {
      setError("Could not load announcements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm, scope: "semester" });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(a: Announcement) {
    setEditing(a);
    setForm({
      title: a.title,
      category: a.category,
      eventDate: a.eventDate ?? "",
      location: a.location ?? "",
      body: a.body ?? "",
      scope: a.departmentId ? (a.semester ? "semester" : "department") : "college",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save() {
    if (!form.title.trim()) {
      setError("Title is required");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        eventDate: form.eventDate || null,
        location: form.location.trim(),
        body: form.body.trim(),
        departmentId: form.scope === "college" ? null : departmentId,
        semester: form.scope === "semester" ? semester : null,
      };
      const res = await fetch(
        editing ? `/api/admin/announcements/${editing.id}` : "/api/admin/announcements",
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

  async function remove(a: Announcement) {
    if (!confirm(`Delete "${a.title}"?`)) return;
    await fetch(`/api/admin/announcements/${a.id}`, { method: "DELETE" });
    await load();
  }

  function scopeLabel(a: Announcement) {
    if (!a.departmentId) return "All departments";
    if (a.semester) return `${a.department} · Sem ${a.semester}`;
    return a.department ?? "Department";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <p className="text-sm text-muted">
          Notices, events, exams and deadlines shown to students
        </p>
        <button onClick={openAdd} className="btn btn-primary ml-auto">
          <Plus className="h-4 w-4" /> New announcement
        </button>
      </div>

      {error && !modalOpen && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-muted">
          <Spinner /> Loading announcements…
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No announcements yet"
          hint="Post a notice, event, exam date or deadline."
          action={
            <button onClick={openAdd} className="btn btn-primary">
              <Plus className="h-4 w-4" /> New announcement
            </button>
          }
        />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {items.map((a) => (
            <div key={a.id} className="flex items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{a.title}</p>
                  <Badge tone={TONE[a.category] ?? "neutral"}>{a.category}</Badge>
                  <Badge tone="neutral">{scopeLabel(a)}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted">
                  {formatDate(a.eventDate)}
                  {a.location ? ` · ${a.location}` : ""}
                </p>
                {a.body && <p className="mt-1 line-clamp-2 text-xs text-muted">{a.body}</p>}
              </div>
              <button
                onClick={() => openEdit(a)}
                className="rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-paper hover:text-ink"
              >
                Edit
              </button>
              <button
                onClick={() => remove(a)}
                className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-danger"
                aria-label="Delete"
              >
                <Trash className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit announcement" : "New announcement"}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn btn-ghost">
              Cancel
            </button>
            <button onClick={save} disabled={saving} className="btn btn-primary">
              {saving ? <Spinner /> : null}
              {editing ? "Save changes" : "Post"}
            </button>
          </>
        }
      >
        {error && modalOpen && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <Field label="Title">
          <input
            className="input"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Internal Assessment II begins"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select
              className="input"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              type="date"
              className="input"
              value={form.eventDate}
              onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
            />
          </Field>
        </div>
        <Field label="Who should see it">
          <select
            className="input"
            value={form.scope}
            onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value as Scope }))}
          >
            <option value="college">All departments</option>
            <option value="department">{department} department</option>
            <option value="semester">
              {department} · Semester {semester}
            </option>
          </select>
        </Field>
        <Field label="Location (optional)">
          <input
            className="input"
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            placeholder="Main Auditorium"
          />
        </Field>
        <Field label="Details">
          <textarea
            className="input min-h-20 resize-y"
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
            placeholder="What should students know?"
          />
        </Field>
      </Modal>
    </div>
  );
}
