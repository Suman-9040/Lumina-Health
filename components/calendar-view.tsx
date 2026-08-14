"use client";

import { useEffect, useMemo, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import { StatusBadge } from "@/components/status-badge";
import type { Appointment } from "@/lib/types";
import { formatTime12 } from "@/lib/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfMonth(year: number, month: number): Date {
  return new Date(year, month, 1);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function CalendarView() {
  const [today] = useState(() => toISO(new Date()));
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [selected, setSelected] = useState<string>(today);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await fetch("/api/appointments", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load appointments");
        const data = (await res.json()) as { appointments: Appointment[] };
        if (!cancelled) setAppointments(data.appointments);
      } catch {
        if (!cancelled) setError("Could not load the calendar. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  const byDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const a of appointments ?? []) {
      const list = map.get(a.date) ?? [];
      list.push(a);
      map.set(a.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [appointments]);

  const days = useMemo(() => {
    const first = startOfMonth(cursor.year, cursor.month);
    const offset = first.getDay();
    const cells: (Date | null)[] = Array(offset).fill(null);
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(cursor.year, cursor.month, d));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  const selectedAppointments = appointments
    ? byDate.get(selected) ?? []
    : [];

  function move(delta: number) {
    setCursor((c) => {
      const d = new Date(c.year, c.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  return (
    <div className="space-y-lg">
      <div className="flex items-center justify-between flex-wrap gap-sm">
        <div className="flex items-center gap-sm">
          <h1 className="font-headline-lg text-headline-lg text-primary">
            {monthLabel}
          </h1>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCursor({ year: now.getFullYear(), month: now.getMonth() });
            }}
            className="border border-outline-variant text-on-surface-variant font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-surface-container-low transition-colors"
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-xs">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous month"
            className="material-symbols-outlined text-primary hover:bg-secondary-container p-2 rounded-full transition-colors"
          >
            chevron_left
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next month"
            className="material-symbols-outlined text-primary hover:bg-secondary-container p-2 rounded-full transition-colors"
          >
            chevron_right
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
        </div>
      )}

      <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
        <div className="grid grid-cols-7 border-b border-outline-variant">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              className="py-sm text-center font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant"
            >
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((date, i) => {
            if (!date) {
              return <div key={`empty-${i}`} className="min-h-[56px] sm:min-h-[72px] border-b border-outline-variant/50 bg-surface-container-lowest" />;
            }
            const iso = toISO(date);
            const list = byDate.get(iso) ?? [];
            const isToday = iso === today;
            const isSelected = iso === selected;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelected(iso)}
                className={`min-h-[56px] sm:min-h-[72px] flex flex-col items-start gap-[2px] sm:gap-xs p-[2px] sm:p-xs text-left border-b border-r border-outline-variant/50 transition-colors ${
                  isSelected
                    ? "bg-secondary-container"
                    : isToday
                      ? "bg-surface-container-low"
                      : "hover:bg-surface-container-low"
                }`}
              >
                <span
                  className={`flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full font-label-md text-label-md ${
                    isToday
                      ? "bg-primary text-on-primary"
                      : "text-on-surface"
                  }`}
                >
                  {date.getDate()}
                </span>
                {list.length > 0 && (
                  <div className="flex flex-wrap gap-[2px] sm:gap-[3px]">
                    {list.slice(0, 3).map((a) => (
                      <span
                        key={a.id}
                        className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${
                          a.status === "confirmed"
                            ? "bg-success"
                            : a.status === "cancelled"
                              ? "bg-error"
                              : "bg-warning"
                        }`}
                      />
                    ))}
                    {list.length > 3 && (
                      <span className="font-label-sm text-label-sm text-on-surface-variant leading-none">
                        +{list.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-sm">
          <h2 className="font-headline-md text-headline-md text-primary">
            {new Date(`${selected}T00:00:00`).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </h2>
          <span className="font-label-sm text-label-sm text-on-surface-variant">
            {selectedAppointments.length} appointment
            {selectedAppointments.length === 1 ? "" : "s"}
          </span>
        </div>
        {selectedAppointments.length > 0 ? (
          <ul className="bg-white border border-outline-variant rounded-lg shadow-sm divide-y divide-outline-variant">
            {selectedAppointments.map((a) => (
              <li
                key={a.id}
                className="p-md flex flex-col sm:flex-row sm:items-center gap-xs"
              >
                <div className="w-16 font-label-md text-label-md text-primary tabular-nums shrink-0">
                  {formatTime12(a.time)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-label-md text-on-surface">
                    {a.clientName}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {a.service?.name}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="bg-white border border-outline-variant rounded-lg shadow-sm p-lg text-center">
            <MaterialIcon name="event_busy" className="text-on-surface-variant mb-xs" />
            <p className="font-body-md text-body-md text-on-surface-variant">
              No appointments on this day.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
