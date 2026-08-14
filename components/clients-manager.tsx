"use client";

import { useEffect, useState } from "react";
import { MaterialIcon } from "@/components/material-icon";
import type { Client } from "@/lib/types";

type ClientInput = { name: string; email: string; phone: string; notes: string };

async function apiFetchClients(q: string): Promise<Client[]> {
  const url = q ? `/api/clients?search=${encodeURIComponent(q)}` : "/api/clients";
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load clients");
  const data = (await res.json()) as { clients: Client[] };
  return data.clients;
}

export function ClientsManager() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(q = query) {
    try {
      setClients(await apiFetchClients(q));
      setError(null);
    } catch {
      setError("Could not load clients. Please try again.");
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const clients = await apiFetchClients("");
        if (!cancelled) {
          setClients(clients);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Could not load clients. Please try again.");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  async function createClient(input: ClientInput) {
    setBusy(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as { client?: Client; error?: string };
      if (!res.ok || !data.client) throw new Error(data.error ?? "Could not add client");
      setAdding(false);
      setQuery("");
      setSearch("");
      await load("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add client");
    } finally {
      setBusy(false);
    }
  }

  async function updateClient(id: number, input: ClientInput) {
    setBusy(true);
    try {
      const res = await fetch(`/api/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as { client?: Client; error?: string };
      if (!res.ok || !data.client) throw new Error(data.error ?? "Could not save client");
      setEditingId(null);
      await load(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save client");
    } finally {
      setBusy(false);
    }
  }

  async function removeClient(id: number) {
    if (!window.confirm("Remove this client? Their appointments will be kept.")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not remove client");
      await load(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove client");
    } finally {
      setBusy(false);
    }
  }

  function runSearch(e: React.FormEvent) {
    e.preventDefault();
    setQuery(search);
    load(search);
  }

  return (
    <div className="space-y-md">
      <div className="flex flex-col sm:flex-row gap-sm items-stretch sm:items-center justify-between">
        <form onSubmit={runSearch} className="flex gap-xs flex-1 max-w-[28rem]">
          <div className="relative flex-1">
            <MaterialIcon
              name="search"
              className="absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or phone…"
              className="w-full pl-[40px] pr-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            />
          </div>
          <button
            type="submit"
            className="bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95"
          >
            Search
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            setAdding((v) => !v);
            setError(null);
          }}
          className="inline-flex items-center justify-center gap-xs bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95"
        >
          <MaterialIcon name="person_add" className="text-[18px]" filled />
          Add client
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-xs text-error font-body-sm text-body-sm bg-error-container rounded-md p-sm">
          <MaterialIcon name="error" className="text-[18px]" />
          {error}
          <button type="button" onClick={() => { setError(null); }} className="ml-auto underline font-label-md text-label-md">
            Dismiss
          </button>
        </div>
      )}

      {adding && (
        <ClientForm
          title="Add client"
          submitLabel="Add client"
          onCancel={() => setAdding(false)}
          busy={busy}
          onSubmit={createClient}
        />
      )}

      {clients === null && (
        <div className="flex items-center gap-sm text-on-surface-variant py-lg">
          <MaterialIcon name="progress_activity" className="animate-spin text-primary" />
          <span className="font-body-md text-body-md">Loading clients…</span>
        </div>
      )}

      {clients !== null && clients.length === 0 && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-sm p-lg text-center">
          <MaterialIcon name="group_off" className="text-on-surface-variant mb-xs" />
          <p className="font-body-md text-body-md text-on-surface-variant">
            No clients found{query ? " for that search" : " yet"}.
          </p>
        </div>
      )}

      {clients !== null && clients.length > 0 && (
        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <ul className="divide-y divide-outline-variant">
            {clients.map((c) => (
              <li key={c.id} className="p-md">
                {editingId === c.id ? (
                  <ClientForm
                    title="Edit client"
                    submitLabel="Save"
                    busy={busy}
                    initial={c}
                    onCancel={() => setEditingId(null)}
                    onSubmit={(input) => updateClient(c.id, input)}
                  />
                ) : (
                  <div className="flex items-start gap-sm">
                    <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md shrink-0">
                      {c.name
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() ?? "")
                        .join("")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-xs flex-wrap">
                        <p className="font-label-md text-label-md text-on-surface">
                          {c.name}
                        </p>
                        <span className="font-label-sm text-label-sm text-primary bg-secondary-container px-xs py-[2px] rounded-full">
                          {c.appointmentCount} booking
                          {c.appointmentCount === 1 ? "" : "s"}
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                        {c.email}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </p>
                      {c.notes && (
                        <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
                          {c.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setError(null);
                        }}
                        aria-label="Edit"
                        className="material-symbols-outlined text-on-surface-variant hover:text-primary hover:bg-secondary-container p-2 rounded-full transition-colors"
                      >
                        edit
                      </button>
                      <button
                        type="button"
                        onClick={() => removeClient(c.id)}
                        aria-label="Delete"
                        className="material-symbols-outlined text-on-surface-variant hover:text-error hover:bg-error-container p-2 rounded-full transition-colors"
                      >
                        delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ClientForm({
  title,
  submitLabel,
  onCancel,
  onSubmit,
  busy,
  initial,
}: {
  title: string;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (input: ClientInput) => void;
  busy: boolean;
  initial?: Client;
}) {
  const [values, setValues] = useState<ClientInput>({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    notes: initial?.notes ?? "",
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(values);
      }}
      className="bg-surface-container rounded-lg border border-outline-variant p-md space-y-sm"
    >
      <p className="font-label-md text-label-md text-primary font-bold">{title}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
        <div>
          <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor={`${title}-name`}>
            Full name
          </label>
          <input
            id={`${title}-name`}
            type="text"
            required
            minLength={2}
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
            className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
          />
        </div>
        <div>
          <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor={`${title}-email`}>
            Email
          </label>
          <input
            id={`${title}-email`}
            type="email"
            required
            value={values.email}
            onChange={(e) => setValues({ ...values, email: e.target.value })}
            className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
          />
        </div>
        <div>
          <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor={`${title}-phone`}>
            Phone
          </label>
          <input
            id={`${title}-phone`}
            type="tel"
            value={values.phone}
            onChange={(e) => setValues({ ...values, phone: e.target.value })}
            className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-label-sm text-label-sm text-on-surface-variant mb-xs" htmlFor={`${title}-notes`}>
            Notes
          </label>
          <textarea
            id={`${title}-notes`}
            rows={2}
            value={values.notes}
            onChange={(e) => setValues({ ...values, notes: e.target.value })}
            className="w-full px-sm py-sm rounded-md border border-outline-variant bg-white text-on-surface font-body-md text-body-md outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition resize-none"
          />
        </div>
      </div>
      <div className="flex items-center gap-sm pt-xs">
        <button
          type="submit"
          disabled={busy}
          className="bg-primary text-white font-label-md text-label-md px-md py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="border border-outline text-on-surface-variant font-label-md text-label-md px-md py-sm rounded-full hover:bg-surface-container-low transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
