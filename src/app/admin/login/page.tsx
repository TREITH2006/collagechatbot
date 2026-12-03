"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "../../../components/Logo";
import { Spinner } from "../../../components/admin/ui";

export default function AdminLoginPage() {
  const router = useRouter();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Login failed");
      }
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm animate-fade-up">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size={64} className="mb-4" />
          <h1 className="font-display text-2xl font-semibold">Admin portal</h1>
          <p className="mt-1 text-sm text-muted">
            Sign in to manage timetables, events and notices.
          </p>
        </div>

        <form onSubmit={submit} className="card flex flex-col gap-3 p-5">
          <label className="block">
            <span className="label">Admin ID</span>
            <input
              className="input"
              value={id}
              onChange={(e) => setId(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary mt-1">
            {loading ? <Spinner /> : null}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-muted">
          <a href="/" className="underline underline-offset-2 hover:text-ink">
            ← Back to student chat
          </a>
        </p>
      </div>
    </div>
  );
}
