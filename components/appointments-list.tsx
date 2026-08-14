"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import { StatusBadge } from "@/components/status-badge";
import { ReschedulePicker } from "@/components/reschedule-picker";
import type { Appointment, AppointmentStatus } from "@/lib/types";
import { formatCurrency, formatDateLong, formatTime12 } from "@/lib/format";

const TABS: { key: "all" | AppointmentStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "cancelled", label: "Cancelled" },
];

export function AppointmentsList() {
  const [tab, setTab] = useState<"all" | AppointmentStatus>("all");
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reschedulingId, setReschedulingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await fetch("/api/appointments", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load appointments");
        const data = (await res.json()) as { appointments: Appointment[] };
        if (!cancelled) {
          setAppointments(data.appointments);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load appointments. Please try again.");
        }
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  async function retry() {
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load appointments");
      const data = (await res.json()) as { appointments: Appointment[] };
      setAppointments(data.appointments);
      setError(null);
    } catch {
      setError("Could not load appointments. Please try again.");
    }
  }

  async function updateStatus(id: number, status: AppointmentStatus) {
    setAppointments((prev) =>
      prev
        ? prev.map((a) => (a.id === id ? { ...a, status } : a))
        : prev,
    );
      try {
        await fetch(`/api/appointments/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
      } catch {
        retry();
      }
  }

  const filtered =
    appointments?.filter((a) => tab === "all" || a.status === tab) ?? [];

  const counts = appointments
    ? {
        all: appointments.length,
        pending: appointments.filter((a) => a.status === "pending").length,
        confirmed: appointments.filter((a) => a.status === "confirmed").length,
        cancelled: appointments.filter((a) => a.status === "cancelled").length,
      }
    : null;

  return (
    <div>
      <header className="max-w-3xl mx-auto mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Appointments
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Review, confirm, or cancel scheduled care for your clients.
        </p>
      </header>

      <div className="max-w-3xl mx-auto flex gap-xs overflow-x-auto custom-scrollbar mb-md">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-pressed={active}
              className={`px-sm py-xs rounded-full border font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                active
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-white text-on-surface-variant border-outline-variant hover:border-primary"
              }`}
            >
              {t.label}
              {counts ? ` (${counts[t.key]})` : ""}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="max-w-3xl mx-auto flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
          <button
            type="button"
            onClick={retry}
            className="ml-auto underline font-label-md text-label-md"
          >
            Retry
          </button>
        </div>
      )}

      {appointments === null && !error && (
        <div className="max-w-3xl mx-auto flex items-center gap-sm text-on-surface-variant py-lg">
          <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
          <span className="font-body-md text-body-md">Loading…</span>
        </div>
      )}

      {appointments !== null && filtered.length === 0 && (
        <div className="max-w-3xl mx-auto bg-white border border-outline-variant rounded-lg shadow-sm p-lg text-center">
          <MaterialIcon name="event_busy" className="text-on-surface-variant mb-xs" />
          <p className="font-body-md text-body-md text-on-surface-variant">
            No appointments{tab !== "all" ? " in this status" : ""} yet.
          </p>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="max-w-3xl mx-auto bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <ul className="divide-y divide-outline-variant">
            {filtered.map((a) => (
              <li
                key={a.id}
                className="p-md flex flex-col md:flex-row md:items-center gap-sm"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-xs flex-wrap">
                    <p className="font-label-md text-label-md text-primary">
                      {a.service?.name}
                    </p>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {a.clientName} · {a.clientEmail}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {formatDateLong(a.date)} · {formatTime12(a.time)} ·{" "}
                    {formatCurrency(a.service?.priceCents ?? 0)}
                  </p>
                </div>
                <div className="flex items-center gap-xs shrink-0">
                  {(a.status === "pending" || a.status === "confirmed") && (
                    <button
                      type="button"
                      onClick={() => {
                        setReschedulingId(reschedulingId === a.id ? null : a.id);
                        setError(null);
                      }}
                      className="border border-outline text-on-surface-variant font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-surface-container-low transition-transform active:scale-95"
                    >
                      Reschedule
                    </button>
                  )}
                  {a.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(a.id, "confirmed")}
                      className="bg-primary text-white font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-primary-container transition-transform active:scale-95"
                    >
                      Confirm
                    </button>
                  )}
                  {(a.status === "pending" || a.status === "confirmed") && (
                    <button
                      type="button"
                      onClick={() => updateStatus(a.id, "cancelled")}
                      className="border border-error text-error font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-error-container transition-transform active:scale-95"
                    >
                      Cancel
                    </button>
                  )}
                  {a.status === "cancelled" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(a.id, "pending")}
                      className="border border-outline text-on-surface-variant font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-surface-container-low transition-transform active:scale-95"
                    >
                      Reactivate
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {reschedulingId !== null &&
        appointments?.some((a) => a.id === reschedulingId) && (
          <div className="max-w-3xl mx-auto">
            <ReschedulePicker
              appointment={appointments.find((a) => a.id === reschedulingId)!}
              onDone={() => {
                setReschedulingId(null);
                retry();
              }}
            />
          </div>
        )}
    </div>
  );
}
