"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import { TimeSlot } from "@/components/time-slot";
import type { Appointment, Slot } from "@/lib/types";

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ReschedulePicker({
  appointment,
  onDone,
}: {
  appointment: Appointment;
  onDone: () => void;
}) {
  const today = toISODate(new Date());
  const [date, setDate] = useState(
    appointment.date >= today ? appointment.date : today,
  );
  const [slots, setSlots] = useState<{ date: string; list: Slot[] } | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await fetch(
          `/api/slots?date=${date}&serviceId=${encodeURIComponent(appointment.serviceId)}`,
        );
        if (!res.ok) throw new Error("Failed to load availability");
        const data = (await res.json()) as { slots: Slot[] };
        if (!cancelled) {
          setSlots({ date, list: data.slots });
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Could not load available times.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [date, appointment.serviceId]);

  const currentSlots = slots?.date === date ? slots.list : null;
  const loading = slots === null || slots.date !== date;

  async function confirm() {
    if (!time) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, time }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not reschedule");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reschedule");
      setSaving(false);
    }
  }

  return (
    <div className="bg-surface-container rounded-lg border border-outline-variant p-md mt-sm">
      <div className="flex items-center justify-between mb-sm">
        <p className="font-label-md text-label-md text-primary font-bold">
          Reschedule appointment
        </p>
        <button
          type="button"
          onClick={onDone}
          aria-label="Close reschedule"
          className="material-symbols-outlined text-on-surface-variant hover:text-error p-1 rounded-full transition-colors"
        >
          close
        </button>
      </div>

      <div className="w-full sm:w-auto mb-sm">
        <label
          className="block font-label-sm text-label-sm text-on-surface-variant mb-xs"
          htmlFor={`resched-date-${appointment.id}`}
        >
          New date
        </label>
        <input
          id={`resched-date-${appointment.id}`}
          type="date"
          min={today}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setTime(null);
          }}
          className="px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
        />
      </div>

      <div>
        <p className="font-label-sm text-label-sm text-on-surface-variant mb-xs">
          Available times
        </p>
        {loading && (
          <div className="flex items-center gap-sm text-on-surface-variant py-sm">
            <MaterialIcon name="progress_activity" className="animate-spin text-primary text-[18px]" />
            <span className="font-body-sm text-body-sm">Checking availability…</span>
          </div>
        )}
        {!loading && error && (
          <div className="flex items-center gap-xs text-error font-body-sm text-body-sm py-sm">
            <MaterialIcon name="error" className="text-[18px]" />
            {error}
          </div>
        )}
        {!loading && !error && currentSlots && (
          <div className="flex flex-wrap gap-xs">
            {currentSlots.some((s) => s.available) ? (
              currentSlots.map((slot) => (
                <TimeSlot
                  key={slot.time}
                  time={slot.time}
                  available={slot.available}
                  selected={time === slot.time}
                  onSelect={() => setTime(slot.time)}
                />
              ))
            ) : (
              <p className="font-body-sm text-body-sm text-on-surface-variant py-sm">
                No available times on this date.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-sm pt-sm">
        <button
          type="button"
          disabled={!time || saving}
          onClick={confirm}
          className="bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Saving…" : "Confirm new time"}
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={saving}
          className="border border-outline text-on-surface-variant font-label-md text-label-md px-md py-sm rounded-full hover:bg-surface-container-low transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
