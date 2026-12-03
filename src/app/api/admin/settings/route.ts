import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { COLLEGE } from "@/lib/college";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only an authenticated admin can read this. It powers the Settings tab,
  // which shows the demo login so the account can be handed over.
  return NextResponse.json({
    admin: {
      id: process.env.ADMIN_ID || "admin",
      password: process.env.ADMIN_PASSWORD || "college2026",
      sessionHours: 12,
    },
    college: COLLEGE,
  });
}
