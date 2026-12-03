"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Shield } from "../icons";
import { Badge, Spinner } from "./ui";

type SettingsData = {
  admin: { id: string; password: string; sessionHours: number };
  college: {
    name: string;
    shortName: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    affiliation: string;
    established: number;
    chairperson: string;
    principal: string;
  };
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-0">
      <span className="shrink-0 text-xs text-muted">{label}</span>
      <span className="text-right text-[13px] font-medium">{value}</span>
    </div>
  );
}

export default function SettingsTab() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-muted">
        <Spinner /> Loading settings…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Admin login */}
      <section className="card p-5">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
            <Shield className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Admin login</h2>
            <p className="text-[11px] text-muted">Demo administrator account</p>
          </div>
          <Badge tone="green">Active</Badge>
        </div>

        <div className="rounded-xl border border-line bg-paper/50 px-3">
          <Row label="Admin ID" value={data.admin.id} />
          <div className="flex items-center justify-between gap-4 border-b border-line py-2.5">
            <span className="shrink-0 text-xs text-muted">Password</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[13px] font-medium">
                {showPassword ? data.admin.password : "••••••••••"}
              </span>
              <button
                onClick={() => setShowPassword((v) => !v)}
                className="rounded-md p-1 text-muted transition hover:bg-white hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          <Row label="Session length" value={`${data.admin.sessionHours} hours`} />
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          Change these in <code className="rounded bg-paper px-1 py-0.5">.env.local</code>{" "}
          (<code className="rounded bg-paper px-1 py-0.5">ADMIN_ID</code> /{" "}
          <code className="rounded bg-paper px-1 py-0.5">ADMIN_PASSWORD</code>) before
          going live.
        </p>
      </section>

      {/* College profile */}
      <section className="card p-5">
        <h2 className="mb-3 text-sm font-semibold">College profile</h2>
        <div className="rounded-xl border border-line bg-paper/50 px-3">
          <Row label="Name" value={data.college.name} />
          <Row label="Established" value={String(data.college.established)} />
          <Row label="Affiliation" value={data.college.affiliation} />
          <Row label="Address" value={data.college.address} />
          <Row label="Phone" value={data.college.phone} />
          <Row label="Email" value={data.college.email} />
          <Row label="Principal" value={data.college.principal} />
          <Row label="Chairperson" value={data.college.chairperson} />
          <Row label="Website" value={data.college.website} />
        </div>
      </section>
    </div>
  );
}
