"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import { formatCurrency } from "@/lib/format";

type Report = {
  rangeDays: number;
  totalRevenue: number;
  confirmedCount: number;
  pendingCount: number;
  cancelledCount: number;
  revenueByService: { serviceId: string; name: string; count: number; revenue: number }[];
  bookingsByDay: { date: string; count: number; revenue: number }[];
  statusBreakdown: { status: string; count: number }[];
};

const RANGES = [7, 30, 90];

async function apiFetchReport(range: number): Promise<Report> {
  const res = await fetch(`/api/reports?days=${range}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load report");
  const data = (await res.json()) as { report: Report };
  return data.report;
}

function shortDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "numeric", day: "numeric" });
}

export function ReportsView() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const report = await apiFetchReport(days);
        if (!cancelled) {
          setReport(report);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Could not load the report. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [days]);

  const maxDayCount = report
    ? Math.max(1, ...report.bookingsByDay.map((d) => d.count))
    : 1;
  const labelStep = report
    ? Math.max(1, Math.ceil(report.bookingsByDay.length / 24))
    : 1;

  return (
    <div className="space-y-md">
      <div className="flex items-center gap-xs">
        {RANGES.map((r) => {
          const active = days === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setDays(r)}
              aria-pressed={active}
              className={`px-sm py-xs rounded-full border font-label-sm text-label-sm transition-colors ${
                active
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-white text-on-surface-variant border-outline-variant hover:border-primary"
              }`}
            >
              Last {r} days
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
        </div>
      )}

      {report === null && !error && (
        <div className="flex items-center gap-sm text-on-surface-variant py-lg">
          <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
          <span className="font-body-md text-body-md">Loading report…</span>
        </div>
      )}

      {report !== null && (
        <>
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-sm">
            <KpiCard
              label="Total revenue"
              value={formatCurrency(report.totalRevenue)}
              icon="payments"
              tone="primary"
            />
            <KpiCard
              label="Confirmed"
              value={String(report.confirmedCount)}
              icon="verified"
              tone="success"
            />
            <KpiCard
              label="Pending"
              value={String(report.pendingCount)}
              icon="hourglass_top"
              tone="warning"
            />
            <KpiCard
              label="Cancelled"
              value={String(report.cancelledCount)}
              icon="cancel"
              tone="error"
            />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-sm">
            <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md">
              <h2 className="font-headline-md text-headline-md text-primary mb-sm">
                Bookings per day
              </h2>
              {report.bookingsByDay.some((d) => d.count > 0) ? (
                <div className="overflow-x-auto custom-scrollbar">
                  <div className="flex items-end gap-[3px] h-40 min-w-[480px]">
                    {report.bookingsByDay.map((d, i) => {
                      const showLabel =
                        i % labelStep === 0 ||
                        i === report.bookingsByDay.length - 1;
                      return (
                        <div
                          key={d.date}
                          className="flex-1 flex flex-col items-center gap-xs group"
                        >
                          <span className="font-label-sm text-label-sm text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                            {d.count}
                          </span>
                          <div
                            className="w-full bg-primary-fixed-dim rounded-t-sm group-hover:bg-primary transition-colors"
                            style={{
                              height: `${Math.max(4, (d.count / maxDayCount) * 100)}%`,
                            }}
                          />
                          <span
                            className={`font-label-sm text-label-sm text-on-surface-variant text-[10px] ${
                              showLabel ? "" : "invisible"
                            }`}
                          >
                            {shortDay(d.date)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  No bookings in this period.
                </p>
              )}
            </section>

            <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md">
              <h2 className="font-headline-md text-headline-md text-primary mb-sm">
                Revenue by service
              </h2>
              {report.revenueByService.length > 0 ? (
                <ul className="divide-y divide-outline-variant">
                  {report.revenueByService.map((s) => {
                    const pct =
                      report.totalRevenue > 0
                        ? Math.round((s.revenue / report.totalRevenue) * 100)
                        : 0;
                    return (
                      <li key={s.serviceId} className="py-sm">
                        <div className="flex items-center justify-between gap-sm mb-xs">
                          <span className="font-label-md text-label-md text-on-surface">
                            {s.name}
                          </span>
                          <span className="font-label-md text-label-md text-primary tabular-nums">
                            {formatCurrency(s.revenue)}
                          </span>
                        </div>
                        <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="font-label-sm text-label-sm text-on-surface-variant mt-xs">
                          {s.count} booking{s.count === 1 ? "" : "s"} · {pct}% of revenue
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  No revenue recorded yet.
                </p>
              )}
            </section>
          </div>

          <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md">
            <h2 className="font-headline-md text-headline-md text-primary mb-sm">
              Status breakdown
            </h2>
            <div className="flex flex-col sm:flex-row gap-md">
              {report.statusBreakdown.map((s) => (
                <div key={s.status} className="flex-1">
                  <p className="font-headline-lg text-headline-lg text-primary tabular-nums">
                    {s.count}
                  </p>
                  <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                    {s.status}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: string;
  tone: "primary" | "success" | "warning" | "error";
}) {
  const tones = {
    primary: "bg-primary text-on-primary",
    success: "bg-success text-on-success",
    warning: "bg-warning text-on-warning",
    error: "bg-error text-on-error",
  };
  return (
    <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
      <div className="h-1 bg-primary" />
      <div className="p-md">
        <div className="flex items-center justify-between mb-xs">
          <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            {label}
          </p>
          <span className={`w-9 h-9 rounded-full flex items-center justify-center ${tones[tone]}`}>
            <MaterialIcon name={icon} className="text-[18px]" />
          </span>
        </div>
        <p className="font-headline-xl text-headline-xl text-primary">{value}</p>
      </div>
    </div>
  );
}
