import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { deleteClient, getClient, updateClient } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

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
  const client = numId ? getClient(numId) : undefined;
  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }
  return NextResponse.json({ client });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  if (!numId || !getClient(numId)) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, phone, notes } = (body ?? {}) as {
    name?: unknown;
    phone?: unknown;
    notes?: unknown;
  };

  if (name !== undefined && (typeof name !== "string" || name.trim().length < 2)) {
    return NextResponse.json({ error: "Invalid name value" }, { status: 400 });
  }
  if (phone !== undefined && typeof phone !== "string") {
    return NextResponse.json({ error: "Invalid phone value" }, { status: 400 });
  }
  if (notes !== undefined && typeof notes !== "string") {
    return NextResponse.json({ error: "Invalid notes value" }, { status: 400 });
  }

  const client = updateClient(numId, {
    ...(name !== undefined ? { name: name.trim() } : {}),
    ...(phone !== undefined ? { phone: phone.trim() } : {}),
    ...(notes !== undefined ? { notes: notes.trim() } : {}),
  });
  return NextResponse.json({ client });
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = parseId(id);
  if (!numId || !getClient(numId)) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }
  deleteClient(numId);
  return NextResponse.json({ ok: true });
}
