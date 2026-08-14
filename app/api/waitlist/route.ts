import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { addToWaitlist, getService, listWaitlist } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const VALID_STATUSES = ["waiting", "notified", "fulfilled", "removed"];

export async function GET(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status") ?? undefined;
  if (status && !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status filter" }, { status: 400 });
  }
  return NextResponse.json({ entries: listWaitlist(status) });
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

  const { serviceId, clientName, clientEmail, date } = (body ?? {}) as Record<
    string,
    unknown
  >;

  if (typeof serviceId !== "string" || !getService(serviceId)) {
    return NextResponse.json({ error: "A valid serviceId is required" }, { status: 400 });
  }
  if (typeof clientName !== "string" || clientName.trim().length < 2) {
    return NextResponse.json({ error: "A client name is required" }, { status: 400 });
  }
  if (
    typeof clientEmail !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)
  ) {
    return NextResponse.json({ error: "A valid client email is required" }, { status: 400 });
  }
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "A valid date is required" }, { status: 400 });
  }

  const entry = addToWaitlist({
    serviceId,
    clientName: clientName.trim(),
    clientEmail: clientEmail.trim().toLowerCase(),
    date,
  });
  return NextResponse.json({ entry }, { status: 201 });
}
