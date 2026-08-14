import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient, getClientByEmail, listClients } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const search = searchParams.get("search") ?? undefined;
  return NextResponse.json({ clients: listClients(search) });
}

export async function POST(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, email, phone, notes } = (body ?? {}) as {
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    notes?: unknown;
  };

  if (typeof name !== "string" || name.trim().length < 2) {
    return NextResponse.json({ error: "A client name is required" }, { status: 400 });
  }
  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return NextResponse.json({ error: "A valid client email is required" }, { status: 400 });
  }
  if (phone !== undefined && typeof phone !== "string") {
    return NextResponse.json({ error: "Invalid phone value" }, { status: 400 });
  }
  if (notes !== undefined && typeof notes !== "string") {
    return NextResponse.json({ error: "Invalid notes value" }, { status: 400 });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (getClientByEmail(normalizedEmail)) {
    return NextResponse.json(
      { error: "A client with that email already exists" },
      { status: 409 },
    );
  }

  const client = createClient({
    name: name.trim(),
    email: normalizedEmail,
    phone: typeof phone === "string" && phone.trim() ? phone.trim() : undefined,
    notes: typeof notes === "string" && notes.trim() ? notes.trim() : undefined,
  });
  return NextResponse.json({ client }, { status: 201 });
}
