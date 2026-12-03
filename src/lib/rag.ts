import { db } from "./db";
import { embedBatch, embedText } from "./gemini";

const CHUNK_SIZE = 1100;
const CHUNK_OVERLAP = 180;

/** Split text into overlapping chunks on paragraph/sentence boundaries. */
export function chunkText(text: string): string[] {
  const clean = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];
  if (clean.length <= CHUNK_SIZE) return [clean];

  const paragraphs = clean.split(/\n\s*\n/);
  const chunks: string[] = [];
  let current = "";

  const push = () => {
    if (current.trim()) chunks.push(current.trim());
  };

  for (const para of paragraphs) {
    if (para.length > CHUNK_SIZE) {
      // Long paragraph: split on sentence boundaries.
      const sentences = para.split(/(?<=[.!?])\s+/);
      for (const sentence of sentences) {
        if ((current + " " + sentence).length > CHUNK_SIZE) {
          push();
          current = current.slice(-CHUNK_OVERLAP) + " " + sentence;
        } else {
          current = current ? current + " " + sentence : sentence;
        }
      }
    } else if ((current + "\n\n" + para).length > CHUNK_SIZE) {
      push();
      current = current.slice(-CHUNK_OVERLAP) + "\n\n" + para;
    } else {
      current = current ? current + "\n\n" + para : para;
    }
  }
  push();

  return chunks.filter((c) => c.trim().length > 0);
}

/** Chunk, embed and store a document's text. Replaces any existing chunks. */
export async function indexDocument(documentId: number, text: string): Promise<number> {
  const chunks = chunkText(text);
  db.prepare("DELETE FROM chunks WHERE document_id = ?").run(documentId);

  if (chunks.length === 0) return 0;

  const insert = db.prepare(
    "INSERT INTO chunks (document_id, idx, content, embedding) VALUES (?, ?, ?, ?)"
  );

  const BATCH = 16;
  for (let i = 0; i < chunks.length; i += BATCH) {
    const batch = chunks.slice(i, i + BATCH);
    const embeddings = await embedBatch(batch);
    batch.forEach((content, j) => {
      const embedding = embeddings[j];
      insert.run(
        documentId,
        i + j,
        content,
        embedding ? JSON.stringify(embedding) : null
      );
    });
  }

  return chunks.length;
}

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function keywordScore(query: string, content: string): number {
  const terms = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
  if (terms.length === 0) return 0;
  const haystack = content.toLowerCase();
  let hits = 0;
  for (const term of terms) if (haystack.includes(term)) hits++;
  return hits / terms.length;
}

export type RetrievedChunk = {
  documentId: number;
  filename: string;
  content: string;
  score: number;
};

/** Retrieve the most relevant document chunks for a query, optionally scoped. */
export async function retrieve(
  query: string,
  k = 6,
  scope?: { departmentId?: number; semester?: number }
): Promise<RetrievedChunk[]> {
  const deptId = scope?.departmentId ?? null;
  const semester = scope?.semester ?? null;

  const rows = db
    .prepare(
      `SELECT c.id, c.document_id, c.content, c.embedding, d.filename
       FROM chunks c JOIN documents d ON d.id = c.document_id
       WHERE d.status = 'ready'
         AND (? IS NULL OR d.department_id IS NULL OR d.department_id = ?)
         AND (? IS NULL OR d.semester IS NULL OR d.semester = ?)`
    )
    .all(deptId, deptId, semester, semester) as {
    id: number;
    document_id: number;
    content: string;
    embedding: string | null;
    filename: string;
  }[];

  if (rows.length === 0) return [];

  const queryEmbedding = await embedText(query);

  const scored = rows.map((row) => {
    let vectorScore = 0;
    if (queryEmbedding && row.embedding) {
      try {
        vectorScore = cosine(queryEmbedding, JSON.parse(row.embedding) as number[]);
      } catch {
        vectorScore = 0;
      }
    }
    const kw = keywordScore(query, row.content);
    // Blend: vector dominates when available, keyword keeps it useful in mock mode.
    const score = queryEmbedding ? vectorScore * 0.8 + kw * 0.2 : kw;
    return {
      documentId: row.document_id,
      filename: row.filename,
      content: row.content,
      score,
    };
  });

  return scored
    .filter((s) => s.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
