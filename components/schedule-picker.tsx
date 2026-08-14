"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MaterialIcon } from "@/components/material-icon";
import { TimeSlot } from "@/components/time-slot";
import type { Service, Slot } from "@/lib/types";
import { addDays } from "@/lib/format";

type SchedulePickerProps = {
  service: Service;
  initialDate: string;
};

const DAYS_TO_SHOW = 14;

function buildDateOptions(initialDate: string) {
  return Array.from({ length: DAYS_TO_SHOW }, (_, i) => {
    const iso = addDays(initialDate, i);
    const d = new Date(`${iso}T00:00:00`);
    return {
      iso,
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
      day: d.getDate(),
      isToday: i === 0,
    };
  });
}

export function SchedulePicker({ service, initialDate }: SchedulePickerProps) {
  const router = useRouter();
  const [dates] = useState(() => buildDateOptions(initialDate));
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<{ date: string; list: Slot[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestIdRef.current;
    async function run() {
      try {
        const res = await fetch(
          `/api/slots?date=${selectedDate}&serviceId=${encodeURIComponent(service.id)}`,
        );
        if (!res.ok) throw new Error("Failed to load availability");
        const data = (await res.json()) as { slots: Slot[] };
        if (cancelled || requestIdRef.current !== requestId) return;
        setSlots({ date: selectedDate, list: data.slots });
        setError(null);
      } catch {
        if (cancelled || requestIdRef.current !== requestId) return;
        setError("Could not load available times. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, service.id]);

  const currentSlots = slots?.date === selectedDate ? slots.list : null;
  const loading = slots === null || slots.date !== selectedDate;
  const availableCount = currentSlots?.filter((s) => s.available).length ?? 0;

  return (
    <div className="space-y-lg">
      <section>
        <h2 className="font-headline-lg text-headline-lg text-primary mb-sm">
          Select a date
        </h2>
        <div className="flex gap-xs overflow-x-auto custom-scrollbar pb-xs">
          {dates.map((d) => {
            const active = d.iso === selectedDate;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => {
                  setSelectedTime(null);
                  setSelectedDate(d.iso);
                }}
                aria-pressed={active}
                className={`flex flex-col items-center gap-[2px] min-w-[64px] px-sm py-sm rounded-lg border transition-all ${
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-white text-on-surface-variant border-outline-variant hover:border-primary"
                }`}
              >
                <span className="font-label-sm text-label-sm uppercase">
                  {d.isToday ? "Today" : d.weekday}
                </span>
                <span className="font-headline-md text-headline-md">{d.day}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-sm">
          <h2 className="font-headline-lg text-headline-lg text-primary">
            Select a time
          </h2>
          {!loading && slots && (
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {availableCount} available
            </span>
          )}
        </div>

        {loading && (
          <div className="flex items-center gap-sm text-on-surface-variant py-md">
            <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
            <span className="font-body-md text-body-md">Checking availability…</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-sm text-error py-md">
            <MaterialIcon name="error" />
            <span className="font-body-md text-body-md">{error}</span>
          </div>
        )}

        {!loading && !error && currentSlots && (
          <div className="flex flex-wrap gap-sm">
            {currentSlots.map((slot) => (
              <TimeSlot
                key={slot.time}
                time={slot.time}
                available={slot.available}
                selected={selectedTime === slot.time}
                onSelect={() => setSelectedTime(slot.time)}
              />
            ))}
          </div>
        )}
      </section>

      <div className="flex items-center justify-between gap-md border-t border-outline-variant pt-md">
        <div className="text-on-surface-variant font-body-sm text-body-sm">
          {selectedDate && selectedTime ? (
            <span>
              {service.name} on {selectedDate} at {selectedTime}
            </span>
          ) : (
            "Pick a date and time to continue"
          )}
        </div>
        <button
          type="button"
          disabled={!selectedTime}
          onClick={() =>
            router.push(
              `/book/${service.id}/confirm?date=${selectedDate}&time=${selectedTime}`,
            )
          }
          className="bg-primary text-white font-label-md text-label-md px-lg py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
