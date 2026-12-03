"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  FileText,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from "../icons";
import { Logo, LogoLoader } from "../Logo";
import OverviewTab from "./OverviewTab";
import SubjectsTab from "./SubjectsTab";
import TimetableTab from "./TimetableTab";
import AnnouncementsTab from "./AnnouncementsTab";
import CalendarTab from "./CalendarTab";
import DocumentsTab from "./DocumentsTab";
import SettingsTab from "./SettingsTab";

type TabId =
  | "overview"
  | "subjects"
  | "timetable"
  | "announcements"
  | "calendar"
  | "files"
  | "settings";

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: "overview", label: "Overview", icon: Sparkles },
  { id: "subjects", label: "Subjects", icon: Users },
  { id: "timetable", label: "Timetable", icon: BookOpen },
  { id: "announcements", label: "Announcements", icon: Megaphone },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "files", label: "Files", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
];

type Department = { id: number; code: string; name: string };

export default function AdminDashboard({ collegeName }: { collegeName: string }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<TabId>("overview");
  const [mobileNav, setMobileNav] = useState(false);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptCode, setDeptCode] = useState("CSE");
  const [semester, setSemester] = useState(5);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((data: { authenticated: boolean }) => {
        if (!data.authenticated) router.replace("/admin/login");
        else setChecking(false);
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  useEffect(() => {
    fetch("/api/departments")
      .then((r) => r.json())
      .then((data: { departments: Department[] }) => {
        setDepartments(data.departments || []);
        if (data.departments?.length) {
          const hasCse = data.departments.some((d) => d.code === "CSE");
          setDeptCode(hasCse ? "CSE" : data.departments[0].code);
        }
      })
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LogoLoader label="Checking session…" />
      </div>
    );
  }

  const active = TABS.find((t) => t.id === tab)!;
  const department = departments.find((d) => d.code === deptCode);
  const showScope = tab !== "settings";

  return (
    <div className="flex min-h-dvh">
      {/* Sidebar (desktop) */}
      <aside className="glass hidden w-60 shrink-0 flex-col border-r px-3 py-5 lg:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <Logo size={32} />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold leading-tight">College Info</p>
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Admin</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = t.id === tab;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`pressable flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                  isActive
                    ? "bg-brand-soft font-medium text-brand"
                    : "text-muted hover:bg-white/50 hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-1 border-t border-line pt-3">
          <a
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-white/50 hover:text-ink"
          >
            <Sparkles className="h-4 w-4" /> Student view
          </a>
          <button
            onClick={logout}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-white/50 hover:text-ink"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="glass sticky top-0 z-20 flex items-center gap-3 border-b px-4 py-3 lg:hidden">
          <button
            onClick={() => setMobileNav(true)}
            className="rounded-lg p-1.5 text-muted hover:bg-white/60 hover:text-ink"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <p className="text-sm font-semibold">{active.label}</p>
          <button
            onClick={logout}
            className="ml-auto rounded-lg p-1.5 text-muted hover:bg-white/60 hover:text-ink"
            aria-label="Sign out"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </header>

        {mobileNav && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileNav(false)} />
            <div className="absolute left-0 top-0 h-full w-64 bg-surface p-4 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Admin menu</p>
                  <p className="truncate text-[11px] text-muted">{collegeName}</p>
                </div>
                <button
                  onClick={() => setMobileNav(false)}
                  className="rounded-lg p-1.5 text-muted hover:bg-paper"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setTab(t.id);
                        setMobileNav(false);
                      }}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                        t.id === tab
                          ? "bg-brand-soft font-medium text-brand"
                          : "text-muted hover:bg-paper"
                      }`}
                    >
                      <Icon className="h-4 w-4" /> {t.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6">
          <div className="mb-4 hidden lg:block">
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              {active.label}
            </h1>
          </div>

          {showScope && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <select
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                className="input w-auto min-w-44"
                aria-label="Department"
              >
                {departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="input w-auto"
                aria-label="Semester"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
              <span className="ml-auto text-[11px] text-muted">
                Managing {deptCode} · Semester {semester}
              </span>
            </div>
          )}

          {tab === "overview" && (
            <OverviewTab
              department={deptCode}
              semester={semester}
              onNavigate={setTab}
            />
          )}
          {tab === "subjects" && department && (
            <SubjectsTab
              department={deptCode}
              departmentId={department.id}
              semester={semester}
            />
          )}
          {tab === "timetable" && department && (
            <TimetableTab
              department={deptCode}
              departmentId={department.id}
              semester={semester}
            />
          )}
          {tab === "announcements" && department && (
            <AnnouncementsTab
              department={deptCode}
              departmentId={department.id}
              semester={semester}
            />
          )}
          {tab === "calendar" && department && (
            <CalendarTab department={deptCode} semester={semester} />
          )}
          {tab === "files" && department && (
            <DocumentsTab
              department={deptCode}
              departmentId={department.id}
              semester={semester}
            />
          )}
          {tab === "settings" && <SettingsTab />}
        </main>
      </div>
    </div>
  );
}
