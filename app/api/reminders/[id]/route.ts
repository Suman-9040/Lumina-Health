import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { listReminders, markReminderSent } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function parseId(id: string): number | null {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  if (!numId) {
    return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const status = (body as { status?: unknown })?.status;
  if (status !== "sent") {
    return NextResponse.json(
      { error: "status must be 'sent'" },
      { status: 400 },
    );
  }

  const reminder = markReminderSent(numId);
  if (!reminder) {
    return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
  }
  return NextResponse.json({ reminder });
}

export async function GET(_request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  const found = listReminders().find((r) => r.id === numId);
  if (!found) {
    return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
  }
  return NextResponse.json({ reminder: found });
}
