"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash } from "../icons";
import { EmptyState, Field, Modal, Spinner } from "./ui";

type Subject = {
  id: number;
  code: string;
  name: string;
  faculty: string | null;
  room: string | null;
  semester: number;
  department: string;
};

type FormState = { code: string; name: string; faculty: string; room: string };
const emptyForm: FormState = { code: "", name: "", faculty: "", room: "" };

export default function SubjectsTab({
  department,
  departmentId,
  semester,
}: {
  department: string;
  departmentId: number;
  semester: number;
}) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/subjects?department=${encodeURIComponent(department)}&semester=${semester}`
      );
      const data = await res.json();
      setSubjects(data.subjects || []);
    } catch {
      setError("Could not load subjects");
    } finally {
      setLoading(false);
    }
  }, [department, semester]);

  useEffect(() => {
    load();
  }, [load]);

  function openAdd() {
    setEditing(null);
    setForm(emptyForm);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(s: Subject) {
    setEditing(s);
    setForm({
      code: s.code,
      name: s.name,
      faculty: s.faculty ?? "",
      room: s.room ?? "",
    });
    setError(null);
    setModalOpen(true);
  }

  async function save() {
    if (!form.code.trim() || !form.name.trim()) {
      setError("Code and name are required");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        editing ? `/api/admin/subjects/${editing.id}` : "/api/admin/subjects",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            departmentId,
            semester,
            code: form.code.trim(),
            name: form.name.trim(),
            faculty: form.faculty.trim(),
            room: form.room.trim(),
          }),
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

  async function remove(s: Subject) {
    if (!confirm(`Delete ${s.code} — ${s.name}?`)) return;
    await fetch(`/api/admin/subjects/${s.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <p className="text-sm text-muted">
          {department} · Semester {semester} · {subjects.length} subject
          {subjects.length === 1 ? "" : "s"}
        </p>
        <button onClick={openAdd} className="btn btn-primary ml-auto">
          <Plus className="h-4 w-4" /> Add subject
        </button>
      </div>

      {error && !modalOpen && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-muted">
          <Spinner /> Loading subjects…
        </div>
      ) : subjects.length === 0 ? (
        <EmptyState
          title="No subjects yet"
          hint="Add the subjects and teachers for this semester."
          action={
            <button onClick={openAdd} className="btn btn-primary">
              <Plus className="h-4 w-4" /> Add subject
            </button>
          }
        />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {subjects.map((s) => (
            <div key={s.id} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 shrink-0 rounded-md bg-brand-soft px-2 py-1 font-mono text-[11px] font-semibold text-brand">
                {s.code}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{s.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {s.faculty || "No teacher assigned"}
                  {s.room ? ` · Room ${s.room}` : ""}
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit subject" : "Add subject"}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn btn-ghost">
              Cancel
            </button>
            <button onClick={save} disabled={saving} className="btn btn-primary">
              {saving ? <Spinner /> : null}
              {editing ? "Save changes" : "Add subject"}
            </button>
          </>
        }
      >
        {error && modalOpen && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject code">
            <input
              className="input"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="BCS501"
            />
          </Field>
          <Field label="Room">
            <input
              className="input"
              value={form.room}
              onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
              placeholder="C-301"
            />
          </Field>
        </div>
        <Field label="Subject name">
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Software Engineering and Project Management"
          />
        </Field>
        <Field label="Teacher">
          <input
            className="input"
            value={form.faculty}
            onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
            placeholder="Ms. Dhanalakshmi"
          />
        </Field>
      </Modal>
    </div>
  );
}
