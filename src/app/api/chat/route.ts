import { NextResponse } from "next/server";
import {
  buildStructuredContext,
  buildSystemPrompt,
  getDepartment,
  mockAnswer,
  renderStructuredContext,
} from "@/lib/chat";
import { hasGemini, streamAnswer, type ChatTurn } from "@/lib/gemini";
import { retrieve } from "@/lib/rag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type IncomingMessage = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  let body: { department?: string; semester?: number; messages?: IncomingMessage[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const departmentCode = (body.department || "").trim();
  const semester = Number(body.semester);
  const messages = Array.isArray(body.messages) ? body.messages : [];

  if (!departmentCode) {
    return NextResponse.json({ error: "Department is required" }, { status: 400 });
  }
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    return NextResponse.json({ error: "Semester must be between 1 and 8" }, { status: 400 });
  }
  if (messages.length === 0) {
    return NextResponse.json({ error: "No messages provided" }, { status: 400 });
  }

  const dept = getDepartment(departmentCode);
  if (!dept) {
    return NextResponse.json({ error: "Unknown department" }, { status: 404 });
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const question = (lastUser?.content || "").trim();
  if (!question) {
    return NextResponse.json({ error: "Empty question" }, { status: 400 });
  }

  const ctx = buildStructuredContext(dept, semester);
  const structuredText = renderStructuredContext(ctx);

  let chunks: Awaited<ReturnType<typeof retrieve>> = [];
  try {
    chunks = await retrieve(question, 6, { departmentId: dept.id, semester });
  } catch (err) {
    console.error("[chat] retrieval failed:", err);
  }

  const collegeName =
    process.env.NEXT_PUBLIC_COLLEGE_NAME || "the college";

  const system = buildSystemPrompt({ collegeName, structuredText, chunks });

  // Offline / mock mode: no API key configured.
  if (!hasGemini) {
    return new Response(mockAnswer(question, ctx, chunks), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  }

  // Build conversation history (everything before the final user message).
  const history: ChatTurn[] = messages
    .slice(0, messages.length - 1)
    .slice(-10)
    .filter((m) => m.content?.trim())
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      text: m.content,
    }));

  // Gemini requires the conversation to start with a user turn.
  while (history.length > 0 && history[0].role !== "user") history.shift();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const delta of streamAnswer({ system, history, question })) {
          controller.enqueue(encoder.encode(delta));
        }
      } catch (err) {
        console.error("[chat] generation failed:", err);
        controller.enqueue(
          encoder.encode(
            "\n\n_Sorry — I couldn't generate an answer just now. Please try again._"
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
