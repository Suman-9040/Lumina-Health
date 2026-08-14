import { listAppointments, listServices, localDateString } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { MaterialIcon } from "@/components/material-icon";
import Link from "next/link";
import { formatCurrency, formatDateLong, formatTime12 } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const staff = await getSessionUser();
  const today = localDateString(new Date());
  const appointments = listAppointments();
  const services = listServices();

  const firstName = staff?.name.split(" ")[0] ?? "Dr. Reed";

  const active = appointments.filter((a) => a.status !== "cancelled");
  const todayAppointments = active
    .filter((a) => a.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));
  const upcoming = active.filter((a) => a.date > today);
  const next =
    active
      .filter((a) => a.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] ??
    null;
  const revenue = active.reduce(
    (sum, a) => sum + (a.service?.priceCents ?? 0),
    0,
  );
  const pendingCount = appointments.filter((a) => a.status === "pending").length;
  const recent = [...appointments]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-lg">
      <header className="max-w-3xl">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Good morning, {firstName}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Here&apos;s the pulse of Lumina Health today —{" "}
          {formatDateLong(today)}.
        </p>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-sm">
        <StatCard
          label="Appointments today"
          value={String(todayAppointments.length)}
          icon="today"
          tone="primary"
        />
        <StatCard
          label="Upcoming"
          value={String(upcoming.length)}
          icon="event_available"
          tone="success"
        />
        <StatCard
          label="Pending review"
          value={String(pendingCount)}
          icon="hourglass_top"
          tone="warning"
        />
        <StatCard
          label="Booked revenue"
          value={formatCurrency(revenue)}
          icon="payments"
          tone="primary"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-sm">
        <section className="lg:col-span-1 bg-white border border-outline-variant rounded-lg shadow-sm p-md">
          <div className="flex items-center justify-between mb-sm">
            <h2 className="font-headline-md text-headline-md text-primary">
              Next appointment
            </h2>
            <MaterialIcon name="event_note" className="text-primary" filled />
          </div>
          {next ? (
            <div className="space-y-sm">
              <div className="p-sm bg-surface-container rounded-lg">
                <p className="font-label-md text-label-md text-primary">
                  {next.service?.name}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {formatDateLong(next.date)} · {formatTime12(next.time)}
                </p>
              </div>
              <div className="flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant">
                <span>{next.clientName}</span>
                <StatusBadge status={next.status} />
              </div>
            </div>
          ) : (
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              No upcoming appointments.
            </p>
          )}
          <Link
            href="/book"
            className="mt-sm inline-flex items-center gap-xs text-primary font-label-md text-label-md hover:underline"
          >
            Book a service
            <MaterialIcon name="arrow_forward" className="text-[16px]" />
          </Link>
        </section>

        <section className="lg:col-span-2 bg-white border border-outline-variant rounded-lg shadow-sm p-md">
          <div className="flex items-center justify-between mb-sm">
            <h2 className="font-headline-md text-headline-md text-primary">
              Today&apos;s schedule
            </h2>
            <Link
              href="/appointments"
              className="font-label-sm text-label-sm text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          {todayAppointments.length > 0 ? (
            <ul className="divide-y divide-outline-variant">
              {todayAppointments.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-sm py-sm"
                >
                  <div className="flex items-center gap-sm">
                    <div className="w-14 font-label-md text-label-md text-primary text-right tabular-nums">
                      {formatTime12(a.time)}
                    </div>
                    <div>
                      <p className="font-label-md text-label-md text-on-surface">
                        {a.clientName}
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {a.service?.name}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-sm py-lg text-center">
              <MaterialIcon name="event_busy" className="text-on-surface-variant" />
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                No appointments scheduled for today.
              </p>
            </div>
          )}
        </section>
      </div>

      <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md">
        <div className="flex items-center justify-between mb-sm">
          <h2 className="font-headline-md text-headline-md text-primary">
            Recent activity
          </h2>
          <span className="font-label-sm text-label-sm text-on-surface-variant">
            {services.length} services · {appointments.length} bookings
          </span>
        </div>
        {recent.length > 0 ? (
          <ul className="divide-y divide-outline-variant">
            {recent.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-sm py-sm"
              >
                <div>
                  <p className="font-label-md text-label-md text-on-surface">
                    {a.clientName}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {a.service?.name} · {formatDateLong(a.date)} ·{" "}
                    {formatTime12(a.time)}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            No bookings yet. Use the booking flow to create your first one.
          </p>
        )}
      </section>
    </div>
  );
}
