import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createAppointment,
  getService,
  getSlots,
  listAppointments,
} from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const status = searchParams.get("status") ?? undefined;
  const date = searchParams.get("date") ?? undefined;
  return NextResponse.json({ appointments: listAppointments({ status, date }) });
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

  const { serviceId, clientName, clientEmail, date, time } = (body ?? {}) as Record<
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
    return NextResponse.json({ error: "A valid booking date is required" }, { status: 400 });
  }
  if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) {
    return NextResponse.json({ error: "A valid booking time is required" }, { status: 400 });
  }

  const service = getService(serviceId)!;

  const slot = getSlots(date, service).find((s) => s.time === time);
  if (!slot?.available) {
    return NextResponse.json(
      { error: "That time slot is no longer available" },
      { status: 409 },
    );
  }

  const appointment = createAppointment({
    serviceId,
    clientName: clientName.trim(),
    clientEmail: clientEmail.trim().toLowerCase(),
    date,
    time,
  });

  return NextResponse.json({ appointment }, { status: 201 });
}
