import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { hashPassword } from "@/lib/auth";
import type {
  Appointment,
  AppointmentStatus,
  BusinessSettings,
  Client,
  Reminder,
  Service,
  Slot,
  Staff,
  WaitlistEntry,
} from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "lumina.db");
const SCHEMA_VERSION = 2;

type ServiceRow = {
  id: string;
  name: string;
  description: string;
  durationMins: number;
  priceCents: number;
  popular: number;
  icon: string;
  isVirtual: number;
};

declare global {
  var __luminaDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (globalThis.__luminaDb) return globalThis.__luminaDb;

  mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  const version = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  if (version < SCHEMA_VERSION) {
    migrate(db);
  }

  seedServices(db);
  seedStaff(db);
  ensureSettings(db);

  globalThis.__luminaDb = db;
  return db;
}

function migrate(db: DatabaseSync) {
  // Dev-stage destructive migration: rebuild tables when the schema evolves.
  db.exec(`
    DROP TABLE IF EXISTS reminders;
    DROP TABLE IF EXISTS waitlist;
    DROP TABLE IF EXISTS settings;
    DROP TABLE IF EXISTS staff;
    DROP TABLE IF EXISTS appointments;
    DROP TABLE IF EXISTS clients;
    DROP TABLE IF EXISTS services;
  `);
  createSchema(db);
}

function createSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_mins INTEGER NOT NULL,
      price_cents INTEGER NOT NULL,
      popular INTEGER NOT NULL DEFAULT 0,
      icon TEXT NOT NULL DEFAULT 'medical_services',
      is_virtual INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_id TEXT NOT NULL REFERENCES services(id),
      client_id INTEGER REFERENCES clients(id),
      client_name TEXT NOT NULL,
      client_email TEXT NOT NULL,
      phone TEXT,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      cancel_reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_id TEXT NOT NULL REFERENCES services(id),
      client_name TEXT NOT NULL,
      client_email TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'waiting',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
      channel TEXT NOT NULL DEFAULT 'email',
      due_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      sent_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
    CREATE INDEX IF NOT EXISTS idx_appointments_service ON appointments(service_id);
    CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
    CREATE INDEX IF NOT EXISTS idx_waitlist_date ON waitlist(date);
    CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders(status);
  `);
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

function seedServices(db: DatabaseSync) {
  const count = db
    .prepare("SELECT COUNT(*) AS n FROM services")
    .get() as { n: number };
  if (count.n > 0) return;

  const seed = db.prepare(`
    INSERT INTO services (id, name, description, duration_mins, price_cents, popular, icon, is_virtual)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const services = [
    {
      id: "general-consultation",
      name: "General Consultation",
      description:
        "A comprehensive primary health assessment covering general wellness, vital signs, and preventative health discussions.",
      durationMins: 30,
      priceCents: 8500,
      popular: 1,
      icon: "stethoscope",
      isVirtual: 0,
    },
    {
      id: "specialist-review",
      name: "Specialist Review",
      description:
        "In-depth analysis and second opinion for complex medical cases with our senior clinical specialists.",
      durationMins: 45,
      priceCents: 15000,
      popular: 0,
      icon: "psychiatry",
      isVirtual: 0,
    },
    {
      id: "wellness-screening",
      name: "Wellness Screening",
      description:
        "Proactive health tracking including metabolic panel, nutritional advice, and lifestyle coaching.",
      durationMins: 60,
      priceCents: 12000,
      popular: 0,
      icon: "monitor_heart",
      isVirtual: 0,
    },
    {
      id: "telehealth-followup",
      name: "Telehealth Follow-up",
      description:
        "Remote consultation for prescription renewals or follow-up results review from your previous visits.",
      durationMins: 15,
      priceCents: 4500,
      popular: 0,
      icon: "videocam",
      isVirtual: 1,
    },
  ];

  for (const s of services) {
    seed.run(
      s.id,
      s.name,
      s.description,
      s.durationMins,
      s.priceCents,
      s.popular,
      s.icon,
      s.isVirtual,
    );
  }
}

function seedStaff(db: DatabaseSync) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM staff").get() as { n: number };
  if (count.n > 0) return;

  db.prepare(
    "INSERT INTO staff (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(
    "Dr. Julian Reed",
    "admin@lumina.health",
    hashPassword("lumina123"),
    "director",
    new Date().toISOString(),
  );
}

const DEFAULT_SETTINGS: Record<string, string> = {
  open_time: "09:00",
  close_time: "17:00",
  slot_interval: "30",
  working_days: "0,1,2,3,4,5,6",
  days_off: "[]",
};

function ensureSettings(db: DatabaseSync) {
  const set = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
  );
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    set.run(key, value);
  }
}

export function getSettings(): BusinessSettings {
  const rows = getDb()
    .prepare("SELECT key, value FROM settings")
    .all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;

  let workingDays: number[];
  try {
    workingDays = (map.working_days ?? DEFAULT_SETTINGS.working_days)
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));
  } catch {
    workingDays = [0, 1, 2, 3, 4, 5, 6];
  }

  let daysOff: string[];
  try {
    daysOff = JSON.parse(map.days_off ?? "[]");
  } catch {
    daysOff = [];
  }

  return {
    openTime: map.open_time ?? DEFAULT_SETTINGS.open_time,
    closeTime: map.close_time ?? DEFAULT_SETTINGS.close_time,
    slotIntervalMins: Math.max(5, Number(map.slot_interval) || 30),
    workingDays,
    daysOff,
  };
}

export function updateSettings(patch: Partial<BusinessSettings>): BusinessSettings {
  const db = getDb();
  const set = db.prepare(
    "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
  );
  if (patch.openTime) set.run("open_time", patch.openTime);
  if (patch.closeTime) set.run("close_time", patch.closeTime);
  if (patch.slotIntervalMins) set.run("slot_interval", String(patch.slotIntervalMins));
  if (patch.workingDays) set.run("working_days", patch.workingDays.join(","));
  if (patch.daysOff) set.run("days_off", JSON.stringify(patch.daysOff));
  return getSettings();
}

// --- Services ---

function mapService(row: ServiceRow): Service {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    durationMins: row.durationMins,
    priceCents: row.priceCents,
    popular: row.popular === 1,
    icon: row.icon,
    isVirtual: row.isVirtual === 1,
  };
}

const SERVICE_COLUMNS = `
  id, name, description,
  duration_mins AS durationMins,
  price_cents AS priceCents,
  popular, icon,
  is_virtual AS isVirtual
`;

export function listServices(): Service[] {
  const rows = getDb()
    .prepare(`SELECT ${SERVICE_COLUMNS} FROM services ORDER BY price_cents ASC`)
    .all() as unknown as ServiceRow[];
  return rows.map(mapService);
}

export function getService(id: string): Service | undefined {
  const row = getDb()
    .prepare(`SELECT ${SERVICE_COLUMNS} FROM services WHERE id = ?`)
    .get(id) as unknown as ServiceRow | undefined;
  return row ? mapService(row) : undefined;
}

// --- Clients ---

type ClientRow = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  createdAt: string;
  appointmentCount: number;
};

function mapClient(row: ClientRow): Client {
  return { ...row, phone: row.phone, notes: row.notes };
}

export function listClients(search?: string): Client[] {
  const db = getDb();
  const rows = search
    ? (db
        .prepare(
          `SELECT c.*, (SELECT COUNT(*) FROM appointments a WHERE a.client_id = c.id AND a.status != 'cancelled') AS appointmentCount
           FROM clients c
           WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?
           ORDER BY c.name COLLATE NOCASE`,
        )
        .all(`%${search}%`, `%${search}%`, `%${search}%`) as unknown as ClientRow[])
    : (db
        .prepare(
          `SELECT c.*, (SELECT COUNT(*) FROM appointments a WHERE a.client_id = c.id AND a.status != 'cancelled') AS appointmentCount
           FROM clients c
           ORDER BY c.name COLLATE NOCASE`,
        )
        .all() as unknown as ClientRow[]);
  return rows.map(mapClient);
}

export function getClient(id: number): Client | undefined {
  const row = getDb()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM appointments a WHERE a.client_id = c.id AND a.status != 'cancelled') AS appointmentCount
       FROM clients c WHERE c.id = ?`,
    )
    .get(id) as unknown as ClientRow | undefined;
  return row ? mapClient(row) : undefined;
}

export function getClientByEmail(email: string): Client | undefined {
  const row = getDb()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM appointments a WHERE a.client_id = c.id AND a.status != 'cancelled') AS appointmentCount
       FROM clients c WHERE c.email = ?`,
    )
    .get(email) as unknown as ClientRow | undefined;
  return row ? mapClient(row) : undefined;
}

export function upsertClient(input: {
  name: string;
  email: string;
  phone?: string;
}): Client {
  const existing = getClientByEmail(input.email);
  if (existing) {
    const changes: string[] = [];
    const params: (string | number)[] = [];
    if (input.name && input.name !== existing.name) {
      changes.push("name = ?");
      params.push(input.name);
    }
    if (input.phone && input.phone !== existing.phone) {
      changes.push("phone = ?");
      params.push(input.phone);
    }
    if (changes.length) {
      getDb()
        .prepare(`UPDATE clients SET ${changes.join(", ")} WHERE id = ?`)
        .run(...params, existing.id);
    }
    return getClient(existing.id)!;
  }
  getDb()
    .prepare(
      "INSERT INTO clients (name, email, phone, notes, created_at) VALUES (?, ?, ?, NULL, ?)",
    )
    .run(input.name, input.email, input.phone ?? null, new Date().toISOString());
  return getClientByEmail(input.email)!;
}

export function createClient(input: {
  name: string;
  email: string;
  phone?: string;
  notes?: string;
}): Client {
  getDb()
    .prepare(
      "INSERT INTO clients (name, email, phone, notes, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .run(
      input.name,
      input.email,
      input.phone ?? null,
      input.notes ?? null,
      new Date().toISOString(),
    );
  return getClientByEmail(input.email)!;
}

export function updateClient(
  id: number,
  patch: { name?: string; phone?: string; notes?: string },
): Client | undefined {
  const existing = getClient(id);
  if (!existing) return undefined;
  getDb()
    .prepare("UPDATE clients SET name = ?, phone = ?, notes = ? WHERE id = ?")
    .run(
      patch.name ?? existing.name,
      patch.phone ?? existing.phone ?? null,
      patch.notes ?? existing.notes ?? null,
      id,
    );
  return getClient(id);
}

export function deleteClient(id: number): boolean {
  getDb()
    .prepare("UPDATE appointments SET client_id = NULL WHERE client_id = ?")
    .run(id);
  const result = getDb().prepare("DELETE FROM clients WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

// --- Appointments ---

const APPOINTMENT_COLUMNS = `
  a.id, a.service_id AS serviceId, a.client_id AS clientId,
  a.client_name AS clientName, a.client_email AS clientEmail,
  a.phone, a.date, a.time, a.status, a.cancel_reason AS cancelReason,
  a.created_at AS createdAt,
  s.name AS serviceName, s.description AS serviceDescription,
  s.duration_mins AS serviceDurationMins, s.price_cents AS servicePriceCents,
  s.popular AS servicePopular, s.icon AS serviceIcon,
  s.is_virtual AS serviceIsVirtual
`;

type AppointmentJoinedRow = {
  id: number;
  serviceId: string;
  clientId: number | null;
  clientName: string;
  clientEmail: string;
  phone: string | null;
  date: string;
  time: string;
  status: string;
  cancelReason: string | null;
  createdAt: string;
  serviceName: string;
  serviceDescription: string;
  serviceDurationMins: number;
  servicePriceCents: number;
  servicePopular: number;
  serviceIcon: string;
  serviceIsVirtual: number;
};

function mapAppointment(row: AppointmentJoinedRow): Appointment {
  return {
    id: row.id,
    serviceId: row.serviceId,
    clientId: row.clientId,
    clientName: row.clientName,
    clientEmail: row.clientEmail,
    phone: row.phone,
    date: row.date,
    time: row.time,
    status: row.status as AppointmentStatus,
    cancelReason: row.cancelReason,
    createdAt: row.createdAt,
    service: {
      id: row.serviceId,
      name: row.serviceName,
      description: row.serviceDescription,
      durationMins: row.serviceDurationMins,
      priceCents: row.servicePriceCents,
      popular: row.servicePopular === 1,
      icon: row.serviceIcon,
      isVirtual: row.serviceIsVirtual === 1,
    },
  };
}

export function listAppointments(opts?: {
  status?: string;
  date?: string;
  clientId?: number;
}): Appointment[] {
  const conditions: string[] = [];
  const params: (string | number)[] = [];
  if (opts?.status) {
    conditions.push("a.status = ?");
    params.push(opts.status);
  }
  if (opts?.date) {
    conditions.push("a.date = ?");
    params.push(opts.date);
  }
  if (opts?.clientId) {
    conditions.push("a.client_id = ?");
    params.push(opts.clientId);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = getDb()
    .prepare(
      `SELECT ${APPOINTMENT_COLUMNS} FROM appointments a
       JOIN services s ON s.id = a.service_id
       ${where}
       ORDER BY a.date DESC, a.time DESC`,
    )
    .all(...params) as unknown as AppointmentJoinedRow[];
  return rows.map(mapAppointment);
}

export function getAppointment(id: number): Appointment | undefined {
  const row = getDb()
    .prepare(
      `SELECT ${APPOINTMENT_COLUMNS} FROM appointments a
       JOIN services s ON s.id = a.service_id
       WHERE a.id = ?`,
    )
    .get(id) as unknown as AppointmentJoinedRow | undefined;
  return row ? mapAppointment(row) : undefined;
}

function isSlotFree(date: string, time: string, service: Service, excludeId?: number): boolean {
  const db = getDb();
  const start = timeToMinutes(time);
  const end = start + service.durationMins;
  const booked = db
    .prepare(
      `SELECT time, (SELECT duration_mins FROM services WHERE id = appointments.service_id) AS duration
       FROM appointments
       WHERE date = ? AND status != 'cancelled' AND (? IS NULL OR id != ?)`,
    )
    .all(date, excludeId ?? null, excludeId ?? 0) as unknown as {
    time: string;
    duration: number;
  }[];
  return !booked.some((b) => {
    const bs = timeToMinutes(b.time);
    return start < bs + b.duration && bs < end;
  });
}

export function createAppointment(input: {
  serviceId: string;
  clientName: string;
  clientEmail: string;
  phone?: string;
  date: string;
  time: string;
}): Appointment {
  const db = getDb();
  const service = getService(input.serviceId);
  if (!service) throw new Error("Unknown service");
  if (!isSlotFree(input.date, input.time, service)) {
    throw new Error("That time slot is no longer available");
  }

  const client = upsertClient({
    name: input.clientName,
    email: input.clientEmail,
    phone: input.phone,
  });

  const result = db
    .prepare(
      `INSERT INTO appointments
        (service_id, client_id, client_name, client_email, phone, date, time, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    )
    .run(
      input.serviceId,
      client.id,
      input.clientName,
      input.clientEmail,
      input.phone ?? null,
      input.date,
      input.time,
      new Date().toISOString(),
    );

  const id = Number(result.lastInsertRowid);
  const created = getAppointment(id);
  if (!created) throw new Error("Failed to create appointment");
  createReminderForAppointment(created);
  return created;
}

export function updateAppointment(
  id: number,
  patch: {
    status?: AppointmentStatus;
    date?: string;
    time?: string;
    cancelReason?: string;
  },
): Appointment | undefined {
  const existing = getAppointment(id);
  if (!existing) return undefined;

  if (patch.date || patch.time) {
    const date = patch.date ?? existing.date;
    const time = patch.time ?? existing.time;
    if (!isSlotFree(date, time, existing.service!, id)) {
      throw new Error("That time slot is no longer available");
    }
    getDb()
      .prepare("UPDATE appointments SET date = ?, time = ? WHERE id = ?")
      .run(date, time, id);
    createReminderForAppointment(getAppointment(id)!);
  }

  if (patch.status) {
    getDb()
      .prepare(
        "UPDATE appointments SET status = ?, cancel_reason = COALESCE(?, cancel_reason) WHERE id = ?",
      )
      .run(patch.status, patch.cancelReason ?? null, id);

    if (patch.status === "confirmed") {
      const updated = getAppointment(id);
      if (updated) createReminderForAppointment(updated);
    }
    if (patch.status === "cancelled") {
      notifyWaitlist(existing.serviceId, existing.date);
    }
  }

  return getAppointment(id);
}

export function deleteAppointment(id: number): boolean {
  const result = getDb()
    .prepare("DELETE FROM appointments WHERE id = ?")
    .run(id);
  return Number(result.changes) > 0;
}

// --- Waitlist ---

type WaitlistRow = {
  id: number;
  serviceId: string;
  clientName: string;
  clientEmail: string;
  date: string;
  status: string;
  createdAt: string;
  serviceName: string;
  serviceDescription: string;
  serviceDurationMins: number;
  servicePriceCents: number;
  servicePopular: number;
  serviceIcon: string;
  serviceIsVirtual: number;
};

function mapWaitlist(row: WaitlistRow): WaitlistEntry {
  return {
    id: row.id,
    serviceId: row.serviceId,
    clientName: row.clientName,
    clientEmail: row.clientEmail,
    date: row.date,
    status: row.status as WaitlistEntry["status"],
    createdAt: row.createdAt,
    service: {
      id: row.serviceId,
      name: row.serviceName,
      description: row.serviceDescription,
      durationMins: row.serviceDurationMins,
      priceCents: row.servicePriceCents,
      popular: row.servicePopular === 1,
      icon: row.serviceIcon,
      isVirtual: row.serviceIsVirtual === 1,
    },
  };
}

const WAITLIST_COLUMNS = `
  w.id, w.service_id AS serviceId, w.client_name AS clientName,
  w.client_email AS clientEmail, w.date, w.status, w.created_at AS createdAt,
  s.name AS serviceName, s.description AS serviceDescription,
  s.duration_mins AS serviceDurationMins, s.price_cents AS servicePriceCents,
  s.popular AS servicePopular, s.icon AS serviceIcon, s.is_virtual AS serviceIsVirtual
`;

export function addToWaitlist(input: {
  serviceId: string;
  clientName: string;
  clientEmail: string;
  date: string;
}): WaitlistEntry {
  const db = getDb();
  if (!getService(input.serviceId)) throw new Error("Unknown service");

  const existing = db
    .prepare(
      "SELECT id FROM waitlist WHERE service_id = ? AND client_email = ? AND date = ? AND status = 'waiting'",
    )
    .get(input.serviceId, input.clientEmail, input.date) as { id: number } | undefined;
  if (existing) return getWaitlistEntry(existing.id)!;

  const result = db
    .prepare(
      "INSERT INTO waitlist (service_id, client_name, client_email, date, status, created_at) VALUES (?, ?, ?, ?, 'waiting', ?)",
    )
    .run(
      input.serviceId,
      input.clientName,
      input.clientEmail,
      input.date,
      new Date().toISOString(),
    );
  return getWaitlistEntry(Number(result.lastInsertRowid))!;
}

export function getWaitlistEntry(id: number): WaitlistEntry | undefined {
  const row = getDb()
    .prepare(`SELECT ${WAITLIST_COLUMNS} FROM waitlist w JOIN services s ON s.id = w.service_id WHERE w.id = ?`)
    .get(id) as unknown as WaitlistRow | undefined;
  return row ? mapWaitlist(row) : undefined;
}

export function listWaitlist(status?: string): WaitlistEntry[] {
  const where = status ? "WHERE w.status = ?" : "";
  const rows = status
    ? (getDb()
        .prepare(
          `SELECT ${WAITLIST_COLUMNS} FROM waitlist w JOIN services s ON s.id = w.service_id ${where} ORDER BY w.date ASC, w.created_at ASC`,
        )
        .all(status) as unknown as WaitlistRow[])
    : (getDb()
        .prepare(
          `SELECT ${WAITLIST_COLUMNS} FROM waitlist w JOIN services s ON s.id = w.service_id ${where} ORDER BY w.date ASC, w.created_at ASC`,
        )
        .all() as unknown as WaitlistRow[]);
  return rows.map(mapWaitlist);
}

export function updateWaitlistStatus(
  id: number,
  status: WaitlistEntry["status"],
): WaitlistEntry | undefined {
  getDb().prepare("UPDATE waitlist SET status = ? WHERE id = ?").run(status, id);
  return getWaitlistEntry(id);
}

export function notifyWaitlist(serviceId: string, date: string): number {
  const result = getDb()
    .prepare(
      "UPDATE waitlist SET status = 'notified' WHERE service_id = ? AND date = ? AND status = 'waiting'",
    )
    .run(serviceId, date);
  return Number(result.changes);
}

// --- Reminders ---

function mapReminder(row: {
  id: number;
  appointmentId: number;
  channel: string;
  dueAt: string;
  status: string;
  sentAt: string | null;
  createdAt: string;
  appointmentClientName: string;
  appointmentClientEmail: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentStatus: string;
  serviceName: string;
  serviceId: string;
}): Reminder {
  return {
    id: row.id,
    appointmentId: row.appointmentId,
    channel: row.channel,
    dueAt: row.dueAt,
    status: row.status as Reminder["status"],
    sentAt: row.sentAt,
    createdAt: row.createdAt,
    appointment: {
      id: row.appointmentId,
      serviceId: row.serviceId,
      clientId: null,
      clientName: row.appointmentClientName,
      clientEmail: row.appointmentClientEmail,
      date: row.appointmentDate,
      time: row.appointmentTime,
      status: row.appointmentStatus as AppointmentStatus,
      createdAt: row.createdAt,
      service: getService(row.serviceId),
    },
  };
}

const REMINDER_COLUMNS = `
  r.id, r.appointment_id AS appointmentId, r.channel, r.due_at AS dueAt,
  r.status, r.sent_at AS sentAt, r.created_at AS createdAt,
  a.client_name AS appointmentClientName, a.client_email AS appointmentClientEmail,
  a.date AS appointmentDate, a.time AS appointmentTime, a.status AS appointmentStatus,
  a.service_id AS serviceId, s.name AS serviceName
`;

export function createReminderForAppointment(appointment: Appointment) {
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM reminders WHERE appointment_id = ?")
    .get(appointment.id) as { id: number } | undefined;
  if (existing) return;

  const start = new Date(`${appointment.date}T${appointment.time}:00`);
  const due = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  db.prepare(
    "INSERT INTO reminders (appointment_id, channel, due_at, status, created_at) VALUES (?, 'email', ?, 'pending', ?)",
  ).run(appointment.id, due.toISOString(), new Date().toISOString());
}

export function listReminders(status?: string): Reminder[] {
  const where = status ? "WHERE r.status = ?" : "";
  const params = status ? [status] : [];
  const rows = getDb()
    .prepare(
      `SELECT ${REMINDER_COLUMNS} FROM reminders r
       JOIN appointments a ON a.id = r.appointment_id
       JOIN services s ON s.id = a.service_id
       ${where}
       ORDER BY r.due_at ASC`,
    )
    .all(...params) as unknown as Parameters<typeof mapReminder>[0][];
  return rows.map(mapReminder);
}

export function markReminderSent(id: number): Reminder | undefined {
  getDb()
    .prepare("UPDATE reminders SET status = 'sent', sent_at = ? WHERE id = ?")
    .run(new Date().toISOString(), id);
  const row = getDb()
    .prepare(`SELECT ${REMINDER_COLUMNS} FROM reminders r JOIN appointments a ON a.id = r.appointment_id JOIN services s ON s.id = a.service_id WHERE r.id = ?`)
    .get(id) as unknown as Parameters<typeof mapReminder>[0] | undefined;
  return row ? mapReminder(row) : undefined;
}

// --- Slots ---

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function getSlots(date: string, service: Service): Slot[] {
  const db = getDb();
  const settings = getSettings();

  const dayOfWeek = new Date(`${date}T00:00:00`).getDay();
  if (!settings.workingDays.includes(dayOfWeek)) return [];
  if (settings.daysOff.includes(date)) return [];

  const booked = db
    .prepare(
      `SELECT time, (SELECT duration_mins FROM services WHERE id = appointments.service_id) AS duration
       FROM appointments
       WHERE date = ? AND status != 'cancelled'`,
    )
    .all(date) as unknown as { time: string; duration: number }[];

  const bookedIntervals = booked.map((b) => {
    const start = timeToMinutes(b.time);
    return { start, end: start + b.duration };
  });

  const today = new Date();
  const todayISO = localDateString(today);
  const nowMinutes = today.getHours() * 60 + today.getMinutes();

  const open = timeToMinutes(settings.openTime);
  const close = timeToMinutes(settings.closeTime);
  const step = settings.slotIntervalMins;

  const slots: Slot[] = [];
  for (let start = open; start + service.durationMins <= close; start += step) {
    const end = start + service.durationMins;
    if (date === todayISO && start <= nowMinutes) continue;

    const overlaps = bookedIntervals.some(
      (b) => start < b.end && b.start < end,
    );
    slots.push({ time: minutesToTime(start), available: !overlaps });
  }
  return slots;
}

// --- Reports ---

export type ReportsData = {
  rangeDays: number;
  totalRevenue: number;
  confirmedCount: number;
  pendingCount: number;
  cancelledCount: number;
  revenueByService: { serviceId: string; name: string; count: number; revenue: number }[];
  bookingsByDay: { date: string; count: number; revenue: number }[];
  statusBreakdown: { status: string; count: number }[];
};

export function getReports(rangeDays: number): ReportsData {
  const db = getDb();
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - (rangeDays - 1));
  const startISO = localDateString(start);
  const todayISO = localDateString(today);

  const rows = db
    .prepare(
      `SELECT a.date, a.status,
              s.id AS serviceId, s.name AS name, s.price_cents AS priceCents
       FROM appointments a
       JOIN services s ON s.id = a.service_id
       WHERE a.date >= ? AND a.date <= ?`,
    )
    .all(startISO, todayISO) as unknown as {
    date: string;
    status: string;
    serviceId: string;
    name: string;
    priceCents: number;
  }[];

  let totalRevenue = 0;
  let confirmedCount = 0;
  let pendingCount = 0;
  let cancelledCount = 0;

  const revenueByServiceMap = new Map<
    string,
    { serviceId: string; name: string; count: number; revenue: number }
  >();
  const bookingsByDayMap = new Map<string, { count: number; revenue: number }>();

  for (const r of rows) {
    const active = r.status !== "cancelled";
    if (active) totalRevenue += r.priceCents;
    if (r.status === "confirmed") confirmedCount++;
    else if (r.status === "pending") pendingCount++;
    else cancelledCount++;

    const svc = revenueByServiceMap.get(r.serviceId) ?? {
      serviceId: r.serviceId,
      name: r.name,
      count: 0,
      revenue: 0,
    };
    svc.count++;
    if (active) svc.revenue += r.priceCents;
    revenueByServiceMap.set(r.serviceId, svc);

    const day = bookingsByDayMap.get(r.date) ?? { count: 0, revenue: 0 };
    day.count++;
    if (active) day.revenue += r.priceCents;
    bookingsByDayMap.set(r.date, day);
  }

  const bookingsByDay: ReportsData["bookingsByDay"] = [];
  for (let i = 0; i < rangeDays; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = localDateString(d);
    const day = bookingsByDayMap.get(iso) ?? { count: 0, revenue: 0 };
    bookingsByDay.push({ date: iso, count: day.count, revenue: day.revenue });
  }

  return {
    rangeDays,
    totalRevenue,
    confirmedCount,
    pendingCount,
    cancelledCount,
    revenueByService: [...revenueByServiceMap.values()].sort(
      (a, b) => b.revenue - a.revenue,
    ),
    bookingsByDay,
    statusBreakdown: [
      { status: "confirmed", count: confirmedCount },
      { status: "pending", count: pendingCount },
      { status: "cancelled", count: cancelledCount },
    ],
  };
}

// --- Staff ---

export function getStaffByEmail(email: string): Staff | undefined {
  const row = getDb()
    .prepare("SELECT id, name, email, role FROM staff WHERE email = ?")
    .get(email) as { id: number; name: string; email: string; role: string } | undefined;
  return row ? { ...row } : undefined;
}

export function getStaffById(id: number): Staff | undefined {
  const row = getDb()
    .prepare("SELECT id, name, email, role FROM staff WHERE id = ?")
    .get(id) as { id: number; name: string; email: string; role: string } | undefined;
  return row ? { ...row } : undefined;
}

export function getPasswordHash(email: string): string | undefined {
  const row = getDb()
    .prepare("SELECT password_hash AS hash FROM staff WHERE email = ?")
    .get(email) as { hash: string } | undefined;
  return row?.hash;
}

export function localDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
