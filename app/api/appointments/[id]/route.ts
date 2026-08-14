import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAppointment, updateAppointment } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import type { AppointmentStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATUSES: AppointmentStatus[] = ["confirmed", "pending", "cancelled"];

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || !getAppointment(numId)) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { status, date, time, cancelReason } = (body ?? {}) as {
    status?: unknown;
    date?: unknown;
    time?: unknown;
    cancelReason?: unknown;
  };

  if (status !== undefined && typeof status !== "string") {
    return NextResponse.json({ error: "Invalid status value" }, { status: 400 });
  }
  if (
    status !== undefined &&
    !STATUSES.includes(status as AppointmentStatus)
  ) {
    return NextResponse.json(
      { error: "Status must be one of: confirmed, pending, cancelled" },
      { status: 400 },
    );
  }
  if (date !== undefined && typeof date !== "string") {
    return NextResponse.json({ error: "Invalid date value" }, { status: 400 });
  }
  if (time !== undefined && typeof time !== "string") {
    return NextResponse.json({ error: "Invalid time value" }, { status: 400 });
  }
  if (cancelReason !== undefined && typeof cancelReason !== "string") {
    return NextResponse.json({ error: "Invalid cancelReason value" }, { status: 400 });
  }

  try {
    const appointment = updateAppointment(numId, {
      ...(status !== undefined
        ? { status: status as AppointmentStatus }
        : {}),
      ...(date !== undefined ? { date } : {}),
      ...(time !== undefined ? { time } : {}),
      ...(cancelReason !== undefined ? { cancelReason } : {}),
    });
    return NextResponse.json({ appointment });
  } catch (err) {
    if (err instanceof Error && err.message.includes("no longer available")) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to update appointment" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || !getAppointment(numId)) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const cancelled = updateAppointment(numId, { status: "cancelled" });
  return NextResponse.json({ appointment: cancelled });
}

export async function GET(_request: NextRequest, ctx: Ctx) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const numId = Number(id);
  const appointment = getAppointment(numId);
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }
  return NextResponse.json({ appointment });
}
