"use client";

import { useState } from "react";
import Link from "next/link";
import { MaterialIcon } from "@/components/material-icon";
import type { Appointment, Service } from "@/lib/types";
import { formatCurrency, formatDateLong, formatTime12 } from "@/lib/format";

type BookingFormProps = {
  service: Service;
  date: string;
  time: string;
};

export function BookingForm({ service, date, time }: BookingFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Appointment | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId: service.id, clientName: name, clientEmail: email, date, time }),
      });
      const data = (await res.json()) as { appointment?: Appointment; error?: string };
      if (!res.ok || !data.appointment) {
        throw new Error(data.error ?? "Something went wrong");
      }
      setCreated(data.appointment);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-lg text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-success-container text-success flex items-center justify-center mb-sm">
          <MaterialIcon name="check" filled />
        </div>
        <h2 className="font-headline-lg text-headline-lg text-primary mb-xs">
          Booking confirmed
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant mb-md max-w-[28rem] mx-auto">
          A confirmation has been sent to{" "}
          <span className="font-semibold">{created.clientEmail}</span>.
        </p>
        <div className="max-w-[28rem] mx-auto text-left bg-surface-container rounded-lg p-md space-y-xs mb-md">
          <SummaryRow label="Service" value={created.service?.name ?? service.name} />
          <SummaryRow label="Date" value={formatDateLong(created.date)} />
          <SummaryRow label="Time" value={formatTime12(created.time)} />
          <SummaryRow label="Price" value={formatCurrency(created.service?.priceCents ?? service.priceCents)} />
          <SummaryRow label="Status" value="Pending confirmation" />
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-sm">
          <Link
            href="/appointments"
            className="bg-primary text-white font-label-md text-label-md px-lg py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95"
          >
            View appointments
          </Link>
          <Link
            href="/book"
            className="border border-primary text-primary font-label-md text-label-md px-lg py-sm rounded-full hover:bg-secondary-container transition-transform active:scale-95"
          >
            Book another
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-outline-variant rounded-xl shadow-sm p-md space-y-sm"
    >
      <div>
        <label
          htmlFor="clientName"
          className="block font-label-md text-label-md text-on-surface-variant mb-xs"
        >
          Full name
        </label>
        <input
          id="clientName"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Smith"
          className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
        />
      </div>
      <div>
        <label
          htmlFor="clientEmail"
          className="block font-label-md text-label-md text-on-surface-variant mb-xs"
        >
          Email address
        </label>
        <input
          id="clientEmail"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jane@example.com"
          className="w-full px-sm py-sm rounded-md border border-outline-variant bg-surface text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
        />
      </div>

      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-primary text-white font-label-md text-label-md px-lg py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? "Confirming…" : `Confirm booking · ${formatCurrency(service.priceCents)}`}
      </button>
    </form>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-sm">
      <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        {label}
      </span>
      <span className="font-label-md text-label-md text-primary">{value}</span>
    </div>
  );
}
