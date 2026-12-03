import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY?.trim();

export const hasGemini = Boolean(apiKey);
export const CHAT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const EMBED_MODEL =
  process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";

const FALLBACK_MODELS = (
  process.env.GEMINI_FALLBACK_MODELS ||
  "gemini-flash-lite-latest,gemini-flash-latest"
)
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

/** Primary model first, then fallbacks (deduplicated). */
function modelChain(): string[] {
  return Array.from(new Set([CHAT_MODEL, ...FALLBACK_MODELS]));
}

let client: GoogleGenAI | null = null;

export function getClient(): GoogleGenAI | null {
  if (!apiKey) return null;
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

export type ChatTurn = { role: "user" | "model"; text: string };

/** Embed a single string. Returns null when no API key is configured. */
export async function embedText(text: string): Promise<number[] | null> {
  const ai = getClient();
  if (!ai) return null;
  try {
    const res = await ai.models.embedContent({
      model: EMBED_MODEL,
      contents: text,
    });
    return res.embeddings?.[0]?.values ?? null;
  } catch (err) {
    console.error("[gemini] embedText failed:", err);
    return null;
  }
}

/** Embed many strings in one call. Returns null entries on failure. */
export async function embedBatch(texts: string[]): Promise<(number[] | null)[]> {
  const ai = getClient();
  if (!ai) return texts.map(() => null);
  try {
    const res = await ai.models.embedContent({
      model: EMBED_MODEL,
      contents: texts,
    });
    const embeddings = res.embeddings ?? [];
    return texts.map((_, i) => embeddings[i]?.values ?? null);
  } catch (err) {
    console.error("[gemini] embedBatch failed:", err);
    return texts.map(() => null);
  }
}

/** Stream a grounded answer. Yields text deltas. */
export async function* streamAnswer(opts: {
  system: string;
  history: ChatTurn[];
  question: string;
}): AsyncGenerator<string> {
  const ai = getClient();
  if (!ai) return;

  const contents = [
    ...opts.history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    { role: "user" as const, parts: [{ text: opts.question }] },
  ];

  let lastError: unknown;

  for (const model of modelChain()) {
    let yielded = false;
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: opts.system,
          temperature: 0.4,
          maxOutputTokens: 1400,
        },
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          yielded = true;
          yield text;
        }
      }
      return;
    } catch (err) {
      lastError = err;
      // If we already streamed text, retrying would duplicate output.
      if (yielded) throw err;
      console.warn(
        `[gemini] model ${model} failed, trying next:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  throw lastError ?? new Error("No Gemini model available");
}

/** Transcribe a PDF or image into clean markdown using Gemini's multimodal input. */
export async function extractWithGemini(
  buffer: Buffer,
  mime: string,
  filename: string
): Promise<string> {
  const ai = getClient();
  if (!ai) throw new Error("Gemini API key is not configured");

  const contents = [
    {
      inlineData: {
        mimeType: mime,
        data: buffer.toString("base64"),
      },
    },
    {
      text: `You are a document transcription engine for a college information system.
Transcribe the attached file "${filename}" into complete, clean Markdown.

Rules:
- Preserve ALL factual details: dates, times, room numbers, names, deadlines, fees, instructions.
- Keep tables as Markdown tables.
- Do not summarise, do not add commentary, do not invent anything.
- If the file is an image of a notice, transcribe the notice text verbatim.
- If some text is unreadable, write [unreadable] in its place.
Return only the Markdown.`,
    },
  ];

  let lastError: unknown;
  for (const model of modelChain()) {
    try {
      const res = await ai.models.generateContent({ model, contents });
      return (res.text ?? "").trim();
    } catch (err) {
      lastError = err;
      console.warn(
        `[gemini] extraction with ${model} failed, trying next:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  throw lastError ?? new Error("No Gemini model available for extraction");
}
