"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import type { Service, WaitlistEntry } from "@/lib/types";
import { formatDateLong } from "@/lib/format";

type WaitlistStatus = WaitlistEntry["status"];

async function apiLoadWaitlist(): Promise<{
  entries: WaitlistEntry[];
  services: Service[];
}> {
  const [entriesRes, servicesRes] = await Promise.all([
    fetch("/api/waitlist", { cache: "no-store" }),
    fetch("/api/services", { cache: "no-store" }),
  ]);
  if (!entriesRes.ok || !servicesRes.ok) throw new Error("Failed to load waitlist");
  const entriesData = (await entriesRes.json()) as { entries: WaitlistEntry[] };
  const servicesData = (await servicesRes.json()) as { services: Service[] };
  return { entries: entriesData.entries, services: servicesData.services };
}

const STATUS_STYLES: Record<WaitlistStatus, string> = {
  waiting: "bg-warning-container text-on-warning-container",
  notified: "bg-secondary-container text-on-secondary-container",
  fulfilled: "bg-success-container text-on-success-container",
  removed: "bg-surface-container-high text-on-surface-variant",
};

const STATUS_LABELS: Record<WaitlistStatus, string> = {
  waiting: "Waiting",
  notified: "Notified",
  fulfilled: "Fulfilled",
  removed: "Removed",
};

export function WaitlistManager() {
  const [entries, setEntries] = useState<WaitlistEntry[] | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    serviceId: "",
    clientName: "",
    clientEmail: "",
    date: new Date().toISOString().slice(0, 10),
  });

  async function load() {
    try {
      const data = await apiLoadWaitlist();
      setEntries(data.entries);
      setServices(data.services);
      setError(null);
    } catch {
      setError("Could not load the waitlist. Please try again.");
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const data = await apiLoadWaitlist();
        if (!cancelled) {
          setEntries(data.entries);
          setServices(data.services);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Could not load the waitlist. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { entry?: WaitlistEntry; error?: string };
      if (!res.ok || !data.entry) throw new Error(data.error ?? "Could not add to waitlist");
      setAdding(false);
      setForm({
        serviceId: "",
        clientName: "",
        clientEmail: "",
        date: new Date().toISOString().slice(0, 10),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to waitlist");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: number, status: WaitlistStatus) {
    setBusy(true);
    try {
      const res = await fetch(`/api/waitlist/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Could not update entry");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update entry");
    } finally {
      setBusy(false);
    }
  }

  const waitingCount = entries?.filter((e) => e.status === "waiting").length ?? 0;

  return (
    <div className="space-y-md">
      <div className="flex flex-col sm:flex-row gap-sm items-stretch sm:items-center justify-between">
        <div className="font-body-md text-body-md text-on-surface-variant">
          {waitingCount} client{waitingCount === 1 ? "" : "s"} currently waiting for a slot
        </div>
        <button
          type="button"
          onClick={() => {
            setAdding((v) => !v);
            setError(null);
          }}
          className="inline-flex items-center justify-center gap-xs bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95"
        >
          <MaterialIcon name="add" className="text-[18px]" filled />
          Add to waitlist
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
        </div>
      )}

      {adding && (
        <form
          onSubmit={addEntry}
          className="bg-surface-container rounded-lg border border-outline-variant p-md space-y-sm"
        >
          <p className="font-label-md text-label-md text-primary font-bold">
            Add a client to the waitlist
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="wl-service">
                Service
              </label>
              <select
                id="wl-service"
                required
                value={form.serviceId}
                onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
              >
                <option value="" disabled>
                  Select a service…
                </option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="wl-date">
                Desired date
              </label>
              <input
                id="wl-date"
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="wl-name">
                Client name
              </label>
              <input
                id="wl-name"
                type="text"
                required
                minLength={2}
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor="wl-email">
                Client email
              </label>
              <input
                id="wl-email"
                type="email"
                required
                value={form.clientEmail}
                onChange={(e) => setForm({ ...form, clientEmail: e.target.value })}
                className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
              />
            </div>
          </div>
          <div className="flex items-center gap-sm pt-xs">
            <button
              type="submit"
              disabled={busy}
              className="bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? "Adding…" : "Add to waitlist"}
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              disabled={busy}
              className="border border-outline text-on-surface-variant font-label-md text-label-md px-md py-sm rounded-full hover:bg-surface-container-low transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {entries === null && (
        <div className="flex items-center gap-sm text-on-surface-variant py-lg">
          <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
          <span className="font-body-md text-body-md">Loading waitlist…</span>
        </div>
      )}

      {entries !== null && entries.length === 0 && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-sm p-lg text-center">
          <MaterialIcon name="hourglass_empty" className="text-on-surface-variant mb-xs" />
          <p className="font-body-md text-body-md text-on-surface-variant">
            No one is on the waitlist. Add clients who want a spot if one opens up.
          </p>
        </div>
      )}

      {entries !== null && entries.length > 0 && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <ul className="divide-y divide-outline-variant">
            {entries.map((entry) => (
              <li key={entry.id} className="p-md flex flex-col sm:flex-row sm:items-center gap-sm">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-xs flex-wrap">
                    <p className="font-label-md text-label-md text-on-surface">
                      {entry.clientName}
                    </p>
                    <span
                      className={`inline-flex items-center px-xs py-[2px] rounded-full font-label-sm text-label-sm uppercase font-bold tracking-tight ${STATUS_STYLES[entry.status]}`}
                    >
                      {STATUS_LABELS[entry.status]}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {entry.service?.name} · {formatDateLong(entry.date)}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {entry.clientEmail}
                  </p>
                </div>
                <div className="flex items-center gap-xs shrink-0 flex-wrap">
                  {entry.status === "waiting" && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus(entry.id, "notified")}
                        className="bg-primary text-white font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50"
                      >
                        Offer slot
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus(entry.id, "fulfilled")}
                        className="border border-success text-success font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-success-container transition-transform active:scale-95 disabled:opacity-50"
                      >
                        Fulfill
                      </button>
                    </>
                  )}
                  {(entry.status === "waiting" || entry.status === "notified") && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setStatus(entry.id, "removed")}
                      className="border border-error text-error font-label-sm text-label-sm px-sm py-xs rounded-full hover:bg-error-container transition-transform active:scale-95 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {entries !== null && entries.length > 0 && (
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          Tip: when an appointment is cancelled, clients waiting for that service and date are automatically marked as notified.
        </p>
      )}
    </div>
  );
}
