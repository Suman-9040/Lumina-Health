import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getService, getSlots } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await requireAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const date = searchParams.get("date");
  const serviceId = searchParams.get("serviceId");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "A valid ?date=YYYY-MM-DD is required" }, { status: 400 });
  }
  if (!serviceId) {
    return NextResponse.json({ error: "A valid ?serviceId= is required" }, { status: 400 });
  }

  const service = getService(serviceId);
  if (!service) {
    return NextResponse.json({ error: "Unknown service" }, { status: 404 });
  }

  return NextResponse.json({ date, serviceId, slots: getSlots(date, service) });
}
