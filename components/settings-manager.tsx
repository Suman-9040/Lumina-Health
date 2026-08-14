"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import type { BusinessSettings } from "@/lib/types";
import { formatDateLong } from "@/lib/format";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const INTERVALS = [15, 30, 45, 60];

async function apiFetchSettings(): Promise<BusinessSettings> {
  const res = await fetch("/api/settings", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load settings");
  const data = (await res.json()) as { settings: BusinessSettings };
  return data.settings;
}

export function SettingsManager() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newDayOff, setNewDayOff] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const settings = await apiFetchSettings();
        if (!cancelled) setSettings(settings);
      } catch {
        if (!cancelled) setError("Could not load settings. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  function patch(p: Partial<BusinessSettings>) {
    setSettings((s) => (s ? { ...s, ...p } : s));
    setSaved(false);
  }

  function toggleDay(day: number) {
    if (!settings) return;
    const workingDays = settings.workingDays.includes(day)
      ? settings.workingDays.filter((d) => d !== day)
      : [...settings.workingDays, day].sort();
    patch({ workingDays });
  }

  function addDayOff() {
    if (!settings || !newDayOff) return;
    if (!settings.daysOff.includes(newDayOff)) {
      patch({ daysOff: [...settings.daysOff, newDayOff].sort() });
    }
    setNewDayOff("");
  }

  function removeDayOff(date: string) {
    if (!settings) return;
    patch({ daysOff: settings.daysOff.filter((d) => d !== date) });
  }

  async function save() {
    if (!settings) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openTime: settings.openTime,
          closeTime: settings.closeTime,
          slotIntervalMins: settings.slotIntervalMins,
          workingDays: settings.workingDays,
          daysOff: settings.daysOff,
        }),
      });
      const data = (await res.json()) as { settings?: BusinessSettings; error?: string };
      if (!res.ok || !data.settings) throw new Error(data.error ?? "Could not save settings");
      setSettings(data.settings);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setBusy(false);
    }
  }

  if (!settings) {
    return (
      <div className="flex items-center gap-sm text-on-surface-variant py-lg">
        <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
        <span className="font-body-md text-body-md">Loading settings…</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-md">
      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-xs text-success font-body-sm text-body-sm bg-success-container rounded-md p-sm">
          <MaterialIcon name="check_circle" className="text-[18px]" filled />
          Business hours saved.
        </div>
      )}

      <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md space-y-sm">
        <h2 className="font-headline-md text-headline-md text-primary">
          Daily hours
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="open-time">
              Opening time
            </label>
            <input
              id="open-time"
              type="time"
              value={settings.openTime}
              onChange={(e) => patch({ openTime: e.target.value })}
              className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            />
          </div>
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="close-time">
              Closing time
            </label>
            <input
              id="close-time"
              type="time"
              value={settings.closeTime}
              onChange={(e) => patch({ closeTime: e.target.value })}
              className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            />
          </div>
          <div>
            <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="slot-interval">
              Slot interval
            </label>
            <select
              id="slot-interval"
              value={settings.slotIntervalMins}
              onChange={(e) => patch({ slotIntervalMins: Number(e.target.value) })}
              className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            >
              {INTERVALS.map((i) => (
                <option key={i} value={i}>
                  Every {i} min
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md space-y-sm">
        <h2 className="font-headline-md text-headline-md text-primary">
          Working days
        </h2>
        <div className="flex flex-wrap gap-xs">
          {DAY_NAMES.map((name, day) => {
            const active = settings.workingDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(day)}
                className={`min-w-[52px] px-sm py-sm rounded-lg border font-label-md text-label-md transition-colors ${
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-white text-on-surface-variant border-outline-variant hover:border-primary"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-outline-variant rounded-lg shadow-sm p-md space-y-sm">
        <h2 className="font-headline-md text-headline-md text-primary">
          Days off
        </h2>
        <div className="flex gap-xs">
          <input
            type="date"
            value={newDayOff}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setNewDayOff(e.target.value)}
            className="flex-1 px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
          />
          <button
            type="button"
            onClick={addDayOff}
            className="bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95"
          >
            Add
          </button>
        </div>
        {settings.daysOff.length > 0 ? (
          <ul className="flex flex-wrap gap-sm">
            {settings.daysOff.map((date) => (
              <li
                key={date}
                className="flex items-center gap-xs bg-error-container text-on-error-container font-label-sm text-label-sm px-sm py-xs rounded-full"
              >
                {formatDateLong(date)}
                <button
                  type="button"
                  aria-label={`Remove ${date}`}
                  onClick={() => removeDayOff(date)}
                  className="material-symbols-outlined text-[16px] hover:text-error"
                >
                  close
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            No days off set.
          </p>
        )}
      </section>

      <div className="flex items-center justify-end gap-sm">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="bg-primary text-white font-label-md text-label-md px-lg py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? "Saving…" : "Save business hours"}
        </button>
      </div>
    </div>
  );
}
