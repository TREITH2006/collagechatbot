"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Refresh, Trash, Upload } from "../icons";
import { Badge, EmptyState, Field, Spinner } from "./ui";

type Doc = {
  id: number;
  filename: string;
  mime: string;
  size: number;
  status: "processing" | "ready" | "error";
  error: string | null;
  uploadedAt: string;
  chunks: number;
  departmentId: number | null;
  department: string | null;
  semester: number | null;
};

type Scope = "college" | "department" | "semester";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function DocumentsTab({
  department,
  departmentId,
  semester,
}: {
  department: string;
  departmentId: number;
  semester: number;
}) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [scope, setScope] = useState<Scope>("semester");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/documents");
      const data = await res.json();
      setDocs(data.documents || []);
    } catch {
      setNotice({ type: "err", text: "Could not load documents" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const upload = useCallback(
    async (file: File) => {
      setUploading(true);
      setNotice(null);
      const fd = new FormData();
      fd.append("file", file);
      if (scope !== "college") fd.append("departmentId", String(departmentId));
      if (scope === "semester") fd.append("semester", String(semester));
      try {
        const res = await fetch("/api/admin/documents", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
        setNotice({
          type: "ok",
          text: `“${file.name}” indexed into ${data.chunks} searchable chunk${
            data.chunks === 1 ? "" : "s"
          }.`,
        });
      } catch (err) {
        setNotice({
          type: "err",
          text: err instanceof Error ? err.message : "Upload failed",
        });
      } finally {
        setUploading(false);
        await load();
      }
    },
    [load, scope, departmentId, semester]
  );

  async function remove(doc: Doc) {
    if (!confirm(`Delete “${doc.filename}”? The AI will no longer use it.`)) return;
    await fetch(`/api/admin/documents/${doc.id}`, { method: "DELETE" });
    await load();
  }

  function scopeLabel(doc: Doc) {
    if (!doc.departmentId) return "All departments";
    if (doc.semester) return `${doc.department} · Sem ${doc.semester}`;
    return doc.department ?? "Department";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <p className="text-sm text-muted">Uploaded files become searchable by the AI</p>
        <button onClick={load} className="btn btn-ghost ml-auto" aria-label="Refresh">
          <Refresh className="h-4 w-4" /> Refresh
        </button>
      </div>

      {notice && (
        <p
          className={`rounded-lg px-3 py-2 text-xs ${
            notice.type === "ok"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="card p-4">
        <Field label="Who can this file be used for?">
          <select
            className="input"
            value={scope}
            onChange={(e) => setScope(e.target.value as Scope)}
          >
            <option value="semester">
              {department} · Semester {semester}
            </option>
            <option value="department">{department} department</option>
            <option value="college">All departments</option>
          </select>
        </Field>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) upload(file);
        }}
        className={`card flex flex-col items-center justify-center gap-3 border-dashed px-6 py-10 text-center transition ${
          dragging ? "border-brand bg-brand-soft/40" : ""
        }`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
          {uploading ? <Spinner className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
        </div>
        <div>
          <p className="text-sm font-medium">
            {uploading ? "Reading and indexing…" : "Drop a file here"}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            PDF, image, DOCX, TXT, MD or CSV · up to 20 MB
          </p>
        </div>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn btn-ghost"
        >
          Choose file
        </button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.docx,.txt,.md,.csv,.json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </div>

      <p className="rounded-lg bg-white/50 px-3 py-2 text-[11px] leading-relaxed text-muted">
        <strong className="text-ink">How it works:</strong> text, DOCX and CSV are read
        directly. PDFs and photos are transcribed by Gemini, so they need a
        <code className="mx-1 rounded bg-white px-1 py-0.5">GEMINI_API_KEY</code>
        in <code className="rounded bg-white px-1 py-0.5">.env.local</code>.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted">
          <Spinner /> Loading files…
        </div>
      ) : docs.length === 0 ? (
        <EmptyState
          title="No files yet"
          hint="Upload a notice, circular or timetable PDF and students can ask about it."
        />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {docs.map((doc) => (
            <div key={doc.id} className="flex items-start gap-3 px-4 py-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-muted">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium">{doc.filename}</p>
                  {doc.status === "ready" && (
                    <Badge tone="green">
                      {doc.chunks} chunk{doc.chunks === 1 ? "" : "s"}
                    </Badge>
                  )}
                  {doc.status === "processing" && <Badge tone="amber">Processing</Badge>}
                  {doc.status === "error" && <Badge tone="red">Failed</Badge>}
                  <Badge tone="neutral">{scopeLabel(doc)}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted">
                  {formatSize(doc.size)} · {formatDate(doc.uploadedAt)}
                </p>
                {doc.status === "error" && doc.error && (
                  <p className="mt-1 text-[11px] text-red-600">{doc.error}</p>
                )}
              </div>
              <button
                onClick={() => remove(doc)}
                className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-danger"
                aria-label="Delete"
              >
                <Trash className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
