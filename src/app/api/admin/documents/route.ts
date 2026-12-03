import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { extractText } from "@/lib/extract";
import { indexDocument } from "@/lib/rag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rows = db
    .prepare(
      `SELECT d.id, d.filename, d.mime, d.size, d.status, d.error,
              d.uploaded_at AS uploadedAt, d.department_id AS departmentId, d.semester,
              dept.code AS department,
              (SELECT COUNT(*) FROM chunks c WHERE c.document_id = d.id) AS chunks
       FROM documents d
       LEFT JOIN departments dept ON dept.id = d.department_id
       ORDER BY d.uploaded_at DESC`
    )
    .all();
  return NextResponse.json({ documents: rows });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File is larger than 20 MB" }, { status: 413 });
  }

  const departmentRaw = form.get("departmentId");
  const semesterRaw = form.get("semester");
  const departmentId =
    departmentRaw && String(departmentRaw) !== "" ? Number(departmentRaw) : null;
  const semester =
    departmentId && semesterRaw && String(semesterRaw) !== ""
      ? Number(semesterRaw)
      : null;

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type || "application/octet-stream";
  const filename = file.name || "upload";

  const inserted = db
    .prepare(
      `INSERT INTO documents (filename, mime, size, status, uploaded_at, department_id, semester)
       VALUES (?, ?, ?, 'processing', ?, ?, ?)`
    )
    .run(filename, mime, file.size, new Date().toISOString(), departmentId, semester);
  const documentId = Number(inserted.lastInsertRowid);

  try {
    const text = await extractText(buffer, mime, filename);
    if (!text || text.trim().length < 5) {
      throw new Error("No readable text found in this file.");
    }
    const chunkCount = await indexDocument(documentId, text);
    db.prepare(
      "UPDATE documents SET status = 'ready', extracted_text = ?, error = NULL WHERE id = ?"
    ).run(text, documentId);

    return NextResponse.json(
      { id: documentId, chunks: chunkCount, status: "ready" },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Extraction failed";
    db.prepare("UPDATE documents SET status = 'error', error = ? WHERE id = ?").run(
      message,
      documentId
    );
    return NextResponse.json({ id: documentId, status: "error", error: message }, { status: 422 });
  }
}
