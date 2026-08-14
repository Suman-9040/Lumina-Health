import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSettings, updateSettings } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ settings: getSettings() });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { openTime, closeTime, slotIntervalMins, workingDays, daysOff } =
    (body ?? {}) as {
      openTime?: unknown;
      closeTime?: unknown;
      slotIntervalMins?: unknown;
      workingDays?: unknown;
      daysOff?: unknown;
    };

  if (openTime !== undefined && (typeof openTime !== "string" || !/^\d{2}:\d{2}$/.test(openTime))) {
    return NextResponse.json({ error: "openTime must be HH:MM" }, { status: 400 });
  }
  if (closeTime !== undefined && (typeof closeTime !== "string" || !/^\d{2}:\d{2}$/.test(closeTime))) {
    return NextResponse.json({ error: "closeTime must be HH:MM" }, { status: 400 });
  }
  if (
    slotIntervalMins !== undefined &&
    (typeof slotIntervalMins !== "number" ||
      !Number.isInteger(slotIntervalMins) ||
      slotIntervalMins < 5 ||
      slotIntervalMins > 120)
  ) {
    return NextResponse.json({ error: "slotIntervalMins must be between 5 and 120" }, { status: 400 });
  }
  if (workingDays !== undefined) {
    if (
      !Array.isArray(workingDays) ||
      workingDays.some(
        (d) => typeof d !== "number" || !Number.isInteger(d) || d < 0 || d > 6,
      )
    ) {
      return NextResponse.json(
        { error: "workingDays must be an array of numbers 0-6" },
        { status: 400 },
      );
    }
  }
  if (daysOff !== undefined) {
    if (
      !Array.isArray(daysOff) ||
      daysOff.some(
        (d) => typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d),
      )
    ) {
      return NextResponse.json(
        { error: "daysOff must be an array of YYYY-MM-DD strings" },
        { status: 400 },
      );
    }
  }

  const settings = updateSettings({
    ...(openTime !== undefined ? { openTime } : {}),
    ...(closeTime !== undefined ? { closeTime } : {}),
    ...(slotIntervalMins !== undefined ? { slotIntervalMins } : {}),
    ...(workingDays !== undefined ? { workingDays } : {}),
    ...(daysOff !== undefined ? { daysOff } : {}),
  });
  return NextResponse.json({ settings });
}
