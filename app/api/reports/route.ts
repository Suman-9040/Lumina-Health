import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getReports } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const raw = searchParams.get("days") ?? "30";
  const days = Number(raw);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    return NextResponse.json(
      { error: "days must be an integer between 1 and 365" },
      { status: 400 },
    );
  }
  return NextResponse.json({ report: getReports(days) });
}
