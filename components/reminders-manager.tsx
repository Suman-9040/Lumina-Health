"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import type { Reminder } from "@/lib/types";
import { formatDateLong, formatTime12 } from "@/lib/format";

type Filter = "all" | "pending" | "sent";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "sent", label: "Sent" },
];

async function apiFetchReminders(f: Filter): Promise<Reminder[]> {
  const url = f === "all" ? "/api/reminders" : `/api/reminders?status=${f}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load reminders");
  const data = (await res.json()) as { reminders: Reminder[] };
  return data.reminders;
}

function dueLabel(dueAt: string): string {
  const d = new Date(dueAt);
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isOverdue(dueAt: string): boolean {
  return new Date(dueAt).getTime() < Date.now();
}

export function RemindersManager() {
  const [reminders, setReminders] = useState<Reminder[] | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(f: Filter = filter) {
    try {
      setReminders(await apiFetchReminders(f));
      setError(null);
    } catch {
      setError("Could not load reminders. Please try again.");
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const reminders = await apiFetchReminders(filter);
        if (!cancelled) {
          setReminders(reminders);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Could not load reminders. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  async function markSent(id: number) {
    setBusy(true);
    try {
      const res = await fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "sent" }),
      });
      if (!res.ok) throw new Error("Could not update reminder");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update reminder");
    } finally {
      setBusy(false);
    }
  }

  const pendingCount = reminders?.filter((r) => r.status === "pending").length ?? 0;

  return (
    <div className="space-y-md">
      <div className="flex items-center justify-between flex-wrap gap-sm">
        <div className="font-body-md text-body-md text-on-surface-variant">
          {pendingCount} reminder{pendingCount === 1 ? "" : "s"} waiting to be sent
        </div>
        <div className="flex gap-xs">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={active}
                className={`px-sm py-xs rounded-full border font-label-sm text-label-sm transition-colors ${
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-white text-on-surface-variant border-outline-variant hover:border-primary"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
        </div>
      )}

      {reminders === null && !error && (
        <div className="flex items-center gap-sm text-on-surface-variant py-lg">
          <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
          <span className="font-body-md text-body-md">Loading reminders…</span>
        </div>
      )}

      {reminders !== null && reminders.length === 0 && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-sm p-lg text-center">
          <MaterialIcon name="notifications_off" className="text-on-surface-variant mb-xs" />
          <p className="font-body-md text-body-md text-on-surface-variant">
            No reminders in this view.
          </p>
        </div>
      )}

      {reminders !== null && reminders.length > 0 && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <ul className="divide-y divide-outline-variant">
            {reminders.map((r) => {
              const overdue = r.status === "pending" && isOverdue(r.dueAt);
              return (
                <li key={r.id} className="p-md flex flex-col sm:flex-row sm:items-center gap-sm">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${r.status === "sent" ? "bg-success-container text-success" : "bg-warning-container text-warning"}`}>
                    <MaterialIcon name={r.status === "sent" ? "notifications_active" : "schedule"} filled={r.status === "sent"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-xs flex-wrap">
                      <p className="font-label-md text-label-md text-on-surface">
                        {r.appointment?.clientName}
                      </p>
                      <span
                        className={`inline-flex items-center px-xs py-[2px] rounded-full font-label-sm text-label-sm uppercase font-bold tracking-tight ${
                          r.status === "sent"
                            ? "bg-success-container text-on-success-container"
                            : overdue
                              ? "bg-error-container text-on-error-container"
                              : "bg-warning-container text-on-warning-container"
                        }`}
                      >
                        {r.status === "sent"
                          ? "Sent"
                          : overdue
                            ? "Overdue"
                            : "Pending"}
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {r.appointment?.service?.name} ·{" "}
                      {r.appointment
                        ? `${formatDateLong(r.appointment.date)} · ${formatTime12(r.appointment.time)}`
                        : ""}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Due {dueLabel(r.dueAt)} · via {r.channel}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {r.status === "pending" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => markSent(r.id)}
                        className="bg-primary text-white font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50"
                      >
                        Mark sent
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <p className="font-body-sm text-body-sm text-on-surface-variant">
        Reminders are auto-created for new and confirmed appointments, due 24 hours before the visit.
      </p>
    </div>
  );
}
