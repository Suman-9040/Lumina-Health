import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { listReminders } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status") ?? undefined;
  if (status && status !== "pending" && status !== "sent") {
    return NextResponse.json(
      { error: "status must be 'pending' or 'sent'" },
      { status: 400 },
    );
  }
  return NextResponse.json({ reminders: listReminders(status) });
}
