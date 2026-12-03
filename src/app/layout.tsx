import type { Metadata, Viewport } from "next";
import "./globals.css";

const collegeName =
  process.env.NEXT_PUBLIC_COLLEGE_NAME ||
  "Bangalore College of Engineering and Technology";

export const metadata: Metadata = {
  title: `College Info — ${collegeName}`,
  description:
    "Ask about classes, timetables, events, sports and the academic calendar.",
};

export const viewport: Viewport = {
  themeColor: "#f0f5f7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh text-ink antialiased">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <div className="bg-orb bg-orb-1" />
          <div className="bg-orb bg-orb-2" />
          <div className="bg-orb bg-orb-3" />
        </div>
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
