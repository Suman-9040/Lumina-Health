import type { AppointmentStatus } from "@/lib/types";

const STYLES: Record<AppointmentStatus, string> = {
  confirmed: "bg-success-container text-on-success-container",
  pending: "bg-warning-container text-on-warning-container",
  cancelled: "bg-error-container text-on-error-container",
};

const LABELS: Record<AppointmentStatus, string> = {
  confirmed: "Confirmed",
  pending: "Pending",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span
      className={`inline-flex items-center px-xs py-[2px] rounded-full font-label-sm text-label-sm uppercase font-bold tracking-tight ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}
