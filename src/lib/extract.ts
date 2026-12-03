import mammoth from "mammoth";
import { extractWithGemini, hasGemini } from "./gemini";

const TEXT_MIMES = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "text/html",
  "application/json",
]);

const TEXT_EXTENSIONS = [".txt", ".md", ".markdown", ".csv", ".json", ".html", ".htm"];

function extensionOf(filename: string) {
  const i = filename.lastIndexOf(".");
  return i === -1 ? "" : filename.slice(i).toLowerCase();
}

/**
 * Turn an uploaded file into plain text/markdown that can be chunked and embedded.
 * - text-ish files are read directly
 * - .docx is parsed with mammoth
 * - PDFs and images are transcribed by Gemini (multimodal)
 */
export async function extractText(
  buffer: Buffer,
  mime: string,
  filename: string
): Promise<string> {
  const ext = extensionOf(filename);
  const normalizedMime = (mime || "").toLowerCase();

  if (TEXT_MIMES.has(normalizedMime) || TEXT_EXTENSIONS.includes(ext)) {
    return buffer.toString("utf8").trim();
  }

  if (
    normalizedMime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    ext === ".docx"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (normalizedMime === "application/pdf" || ext === ".pdf") {
    if (!hasGemini) {
      throw new Error(
        "PDF uploads need a Gemini API key for text extraction. Add GEMINI_API_KEY to .env.local, or upload a .txt/.md/.docx file instead."
      );
    }
    return extractWithGemini(buffer, "application/pdf", filename);
  }

  if (normalizedMime.startsWith("image/")) {
    if (!hasGemini) {
      throw new Error(
        "Image uploads need a Gemini API key for text extraction. Add GEMINI_API_KEY to .env.local."
      );
    }
    return extractWithGemini(buffer, normalizedMime, filename);
  }

  // Last resort: try UTF-8, and if it looks binary, ask Gemini.
  const asText = buffer.toString("utf8");
  const replacementRatio =
    (asText.match(/\uFFFD/g)?.length ?? 0) / Math.max(asText.length, 1);
  if (replacementRatio < 0.01 && asText.trim().length > 0) {
    return asText.trim();
  }

  if (hasGemini) {
    return extractWithGemini(buffer, normalizedMime || "application/octet-stream", filename);
  }

  throw new Error(`Unsupported file type: ${mime || ext || "unknown"}`);
}
