import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getWaitlistEntry, updateWaitlistStatus } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import type { WaitlistEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_STATUSES: WaitlistEntry["status"][] = [
  "waiting",
  "notified",
  "fulfilled",
  "removed",
];

type Ctx = { params: Promise<{ id: string }> };

function parseId(id: string): number | null {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(_request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  const entry = numId ? getWaitlistEntry(numId) : undefined;
  if (!entry) {
    return NextResponse.json({ error: "Waitlist entry not found" }, { status: 404 });
  }
  return NextResponse.json({ entry });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  if (!numId || !getWaitlistEntry(numId)) {
    return NextResponse.json({ error: "Waitlist entry not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const status = (body as { status?: unknown })?.status;
  if (typeof status !== "string" || !VALID_STATUSES.includes(status as WaitlistEntry["status"])) {
    return NextResponse.json(
      { error: `Status must be one of: ${VALID_STATUSES.join(", ")}` },
      { status: 400 },
    );
  }

  const entry = updateWaitlistStatus(numId, status as WaitlistEntry["status"]);
  return NextResponse.json({ entry });
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  if (!numId || !getWaitlistEntry(numId)) {
    return NextResponse.json({ error: "Waitlist entry not found" }, { status: 404 });
  }
  updateWaitlistStatus(numId, "removed");
  return NextResponse.json({ ok: true });
}
