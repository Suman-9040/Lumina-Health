export type Service = {
  id: string;
  name: string;
  description: string;
  durationMins: number;
  priceCents: number;
  popular: boolean;
  icon: string;
  isVirtual: boolean;
};

export type AppointmentStatus = "confirmed" | "pending" | "cancelled";

export type Appointment = {
  id: number;
  serviceId: string;
  clientId: number | null;
  clientName: string;
  clientEmail: string;
  phone?: string | null;
  date: string;
  time: string;
  status: AppointmentStatus;
  cancelReason?: string | null;
  createdAt: string;
  service?: Service;
};

export type Client = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  notes?: string | null;
  createdAt: string;
  appointmentCount: number;
};

export type WaitlistEntry = {
  id: number;
  serviceId: string;
  clientName: string;
  clientEmail: string;
  date: string;
  status: "waiting" | "notified" | "fulfilled" | "removed";
  createdAt: string;
  service?: Service;
};

export type Reminder = {
  id: number;
  appointmentId: number;
  channel: string;
  dueAt: string;
  status: "pending" | "sent";
  sentAt?: string | null;
  createdAt: string;
  appointment?: Appointment;
};

export type BusinessSettings = {
  openTime: string;
  closeTime: string;
  slotIntervalMins: number;
  workingDays: number[];
  daysOff: string[];
};

export type Staff = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type Slot = {
  time: string;
  available: boolean;
};
