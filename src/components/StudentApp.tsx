"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import DepartmentPicker, { type Department } from "./DepartmentPicker";
import CalendarView, { type CalendarItem } from "./CalendarView";
import { Logo, LogoLoader } from "./Logo";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  Send,
  Sparkles,
  Trophy,
} from "./icons";

type Message = { id: string; role: "user" | "assistant"; content: string };
type View = "assistant" | "calendar";

type Overview = {
  department: Department;
  semester: number;
  today: {
    dayName: string;
    date: string;
    classes: {
      period: number;
      time: string;
      title: string;
      code: string | null;
      faculty: string | null;
      room: string | null;
      isActivity: boolean;
    }[];
  };
  events: {
    title: string;
    category: string;
    when: string;
    location: string | null;
    department: string | null;
  }[];
  calendar: { date: string; title: string; type: string }[];
};

const STORAGE_KEY = "campus.scope";

const SUGGESTIONS = [
  "What classes are scheduled today?",
  "What classes are scheduled tomorrow?",
  "Which events are scheduled this week?",
  "When is the next examination?",
];

const CATEGORY_STYLES: Record<string, { label: string; className: string }> = {
  event: { label: "Event", className: "bg-brand-soft text-brand" },
  sports: { label: "Sports", className: "bg-emerald-50 text-emerald-700" },
  cultural: { label: "Cultural", className: "bg-amber-soft text-amber" },
};

function newId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function StudentApp({ collegeName }: { collegeName: string }) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [dept, setDept] = useState<Department | null>(null);
  const [semester, setSemester] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [view, setView] = useState<View>("assistant");

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [calendarItems, setCalendarItems] = useState<CalendarItem[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /* Load departments + saved choice */
  useEffect(() => {
    let cancelled = false;
    fetch("/api/departments")
      .then((r) => r.json())
      .then((data: { departments: Department[] }) => {
        if (cancelled) return;
        setDepartments(data.departments || []);
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved) as { dept?: string; semester?: number };
            const match = data.departments?.find((d) => d.code === parsed.dept);
            if (match && parsed.semester) {
              setDept(match);
              setSemester(parsed.semester);
            }
          }
        } catch {
          /* ignore malformed storage */
        }
      })
      .catch(() => setError("Unable to load departments. Please verify the server is running."))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, []);

  /* Load sidebar overview */
  useEffect(() => {
    if (!dept || !semester) return;
    let cancelled = false;
    fetch(
      `/api/overview?department=${encodeURIComponent(dept.code)}&semester=${semester}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => !cancelled && data && setOverview(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dept, semester]);

  /* Load calendar items */
  useEffect(() => {
    if (!dept || !semester) return;
    let cancelled = false;
    fetch(
      `/api/calendar?department=${encodeURIComponent(dept.code)}&semester=${semester}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => !cancelled && data && setCalendarItems(data.announcements || []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dept, semester]);

  /* Auto-scroll */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  /* Auto-grow textarea */
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const chooseScope = useCallback((d: Department, s: number) => {
    setDept(d);
    setSemester(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ dept: d.code, semester: s }));
    setShowPicker(false);
    setMessages([]);
    setError(null);
    setView("assistant");
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || !dept || !semester || streaming) return;

      setError(null);
      setInput("");

      const userMsg: Message = { id: newId(), role: "user", content: text };
      const assistantId = newId();
      const assistantMsg: Message = { id: assistantId, role: "assistant", content: "" };

      const history = [...messages, userMsg];
      setMessages([...history, assistantMsg]);
      setStreaming(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            department: dept.code,
            semester,
            messages: history.map((m) => ({ role: m.role, content: m.content })),
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Request failed (${res.status})`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No response stream");

        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: acc } : m))
          );
        }
        if (!acc.trim()) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: "No response was received. Please try again." }
                : m
            )
          );
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Something went wrong";
        setError(message);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId && !m.content
              ? {
                  ...m,
                  content:
                    "_The assistant could not complete this request. Please try again._",
                }
              : m
          )
        );
      } finally {
        setStreaming(false);
      }
    },
    [dept, semester, messages, streaming]
  );

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LogoLoader label="Loading campus information…" />
      </div>
    );
  }

  if (!dept || !semester) {
    return (
      <DepartmentPicker
        departments={departments}
        collegeName={collegeName}
        onSelect={chooseScope}
      />
    );
  }

  if (showPicker) {
    return (
      <DepartmentPicker
        departments={departments}
        collegeName={collegeName}
        onSelect={chooseScope}
        onCancel={() => setShowPicker(false)}
      />
    );
  }

  const nextExam = overview?.calendar.find((c) => c.type === "exam");

  return (
    <div className="flex h-dvh flex-col">
      {/* Header */}
      <header className="glass sticky top-0 z-20 shrink-0 border-b">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-5 py-3">
          <Logo size={36} />
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-semibold leading-tight">
              {collegeName}
            </p>
            <p className="text-[11px] text-muted">Campus Information Assistant</p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-full border border-line bg-white/60 p-0.5 backdrop-blur">
              <button
                onClick={() => setView("assistant")}
                className={`pressable rounded-full px-3 py-1.5 text-xs font-medium ${
                  view === "assistant"
                    ? "bg-brand text-white shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                Assistant
              </button>
              <button
                onClick={() => setView("calendar")}
                className={`pressable rounded-full px-3 py-1.5 text-xs font-medium ${
                  view === "calendar"
                    ? "bg-brand text-white shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                Calendar
              </button>
            </div>

            <button
              onClick={() => setShowPicker(true)}
              className="pressable hidden items-center gap-1.5 rounded-full border border-line bg-white/60 px-3 py-1.5 text-xs font-medium backdrop-blur transition hover:border-brand/40 sm:inline-flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              {dept.code} · Sem {semester}
              <ChevronRight className="h-3.5 w-3.5 text-muted" />
            </button>

            <a
              href="/admin"
              className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-muted transition hover:text-ink lg:inline-block"
            >
              Administrator
            </a>
          </div>
        </div>
      </header>

      {view === "calendar" ? (
        <div className="thin-scroll flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] px-5 py-6">
            <CalendarView
              items={calendarItems}
              title="Academic Calendar"
              subtitle={`${dept.code} · Semester ${semester} · announcements are marked automatically on their scheduled dates.`}
            />
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-5 overflow-hidden px-5">
          {/* Left rail */}
          <aside className="thin-scroll hidden w-[280px] shrink-0 overflow-y-auto py-5 xl:block">
            <section className="card p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                  Today
                </h3>
                <span className="text-[11px] text-muted">{overview?.today.dayName}</span>
              </div>
              {!overview ? (
                <div className="h-24 animate-pulse rounded-lg bg-white/40" />
              ) : overview.today.classes.length === 0 ? (
                <p className="text-sm text-muted">No classes are scheduled today.</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {overview.today.classes.map((c) => (
                    <li key={c.period} className="flex gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-brand-soft text-[10px] font-semibold text-brand">
                        {c.period}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium leading-tight">
                          {c.title}
                          {c.code && (
                            <span className="font-normal text-muted"> ({c.code})</span>
                          )}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                          <Clock className="h-3 w-3" /> {c.time}
                          {c.room && (
                            <>
                              <span className="mx-0.5">·</span>
                              <MapPin className="h-3 w-3" /> {c.room}
                            </>
                          )}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card mt-4 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                Next examination
              </h3>
              {nextExam ? (
                <>
                  <p className="mt-2 text-sm font-medium leading-snug">{nextExam.title}</p>
                  <p className="mt-1 text-[11px] text-muted">{nextExam.date}</p>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">No examination is scheduled.</p>
              )}
            </section>

            <section className="card mt-4 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                Your selection
              </h3>
              <p className="mt-2 text-sm font-medium">
                {dept.code} · Semester {semester}
              </p>
              <button
                onClick={() => setShowPicker(true)}
                className="pressable mt-2 text-[11px] font-medium text-brand hover:underline"
              >
                Change department or semester
              </button>
            </section>
          </aside>

          {/* Chat panel */}
          <main className="card my-5 flex min-w-0 flex-1 flex-col overflow-hidden">
            <div ref={scrollRef} className="thin-scroll flex-1 overflow-y-auto px-5 py-5">
              {messages.length === 0 ? (
                <div className="flex min-h-full items-center justify-center">
                  <div className="w-full max-w-xl animate-fade-up">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-[11px] font-medium text-muted">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {dept.code} · Semester {semester}
                    </div>
                    <h2 className="font-display text-3xl leading-tight tracking-tight">
                      How may I assist you today?
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      You may ask about your timetable, attendance, announcements, events
                      or the academic calendar.
                    </p>

                    <div className="mt-6 grid gap-2 sm:grid-cols-2">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          onClick={() => send(s)}
                          className="pressable group flex items-center justify-between gap-3 rounded-xl border border-line bg-white/70 px-3.5 py-3 text-left text-sm transition hover:border-brand/40 hover:bg-white"
                        >
                          <span>{s}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mx-auto flex max-w-2xl flex-col gap-5">
                  {messages.map((m) =>
                    m.role === "user" ? (
                      <div key={m.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[15px] leading-relaxed text-white shadow-sm">
                          {m.content}
                        </div>
                      </div>
                    ) : (
                      <div key={m.id} className="flex gap-3">
                        <div className="mt-0.5 shrink-0">
                          <Logo size={28} />
                        </div>
                        <div className="min-w-0 flex-1 pt-0.5">
                          {m.content ? (
                            <div className="md">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {m.content}
                              </ReactMarkdown>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 py-2">
                              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
                              <span
                                className="typing-dot h-1.5 w-1.5 rounded-full bg-muted"
                                style={{ animationDelay: "0.15s" }}
                              />
                              <span
                                className="typing-dot h-1.5 w-1.5 rounded-full bg-muted"
                                style={{ animationDelay: "0.3s" }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="shrink-0 border-t border-line px-4 pb-4 pt-3">
              <div className="mx-auto max-w-2xl">
                {error && (
                  <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </p>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(input);
                  }}
                  className="flex items-end gap-2 rounded-2xl border border-line bg-white/80 p-2 shadow-[0_18px_40px_-30px_rgba(11,18,32,0.55)] transition focus-within:border-brand/50 focus-within:bg-white"
                >
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send(input);
                      }
                    }}
                    rows={1}
                    placeholder="Ask about your timetable…"
                    className="max-h-40 flex-1 resize-none overflow-hidden bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-muted/70"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || streaming}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-dark active:scale-95 disabled:opacity-40"
                    aria-label="Send"
                  >
                    <Send className="h-4.5 w-4.5" />
                  </button>
                </form>
                <p className="mt-2 text-center text-[11px] text-muted">
                  Responses are generated from official college records. Please confirm
                  critical details with the department office.
                </p>
              </div>
            </div>
          </main>

          {/* Right rail */}
          <aside className="thin-scroll hidden w-[300px] shrink-0 overflow-y-auto py-5 lg:block">
            {overview ? (
              <div className="flex flex-col gap-4">
                <section className="card p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                      Upcoming events
                    </h3>
                    <button
                      onClick={() => setView("calendar")}
                      className="pressable text-[11px] font-medium text-brand hover:underline"
                    >
                      Calendar
                    </button>
                  </div>
                  {overview.events.length === 0 ? (
                    <p className="text-sm text-muted">No events are listed.</p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {overview.events.map((e, i) => {
                        const style =
                          CATEGORY_STYLES[e.category] ?? CATEGORY_STYLES.event;
                        return (
                          <li key={i} className="flex gap-2.5">
                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${style.className}`}
                            >
                              {e.category === "sports" ? (
                                <Trophy className="h-3.5 w-3.5" />
                              ) : e.category === "cultural" ? (
                                <Sparkles className="h-3.5 w-3.5" />
                              ) : (
                                <BookOpen className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[13px] font-medium leading-tight">
                                {e.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-muted">{e.when}</p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section className="card p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                      Academic calendar
                    </h3>
                    <button
                      onClick={() => setView("calendar")}
                      className="pressable text-[11px] font-medium text-brand hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  {overview.calendar.length === 0 ? (
                    <p className="text-sm text-muted">Nothing is scheduled.</p>
                  ) : (
                    <ul className="flex flex-col gap-2.5">
                      {overview.calendar.map((c, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
                          <div>
                            <p className="text-[13px] leading-tight">{c.title}</p>
                            <p className="mt-0.5 text-[11px] text-muted">
                              {c.date} · {c.type}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            ) : (
              <div className="card h-40 animate-pulse bg-white/40" />
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
