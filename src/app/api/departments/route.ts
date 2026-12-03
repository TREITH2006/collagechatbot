import { NextResponse } from "next/server";
import { listDepartments } from "@/lib/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ departments: listDepartments() });
}
