import { MaterialIcon } from "@/components/material-icon";

type StatCardProps = {
  label: string;
  value: string;
  icon: string;
  tone?: "primary" | "success" | "warning" | "error";
  hint?: string;
};

const TONES = {
  primary: "bg-primary text-on-primary",
  success: "bg-success text-on-success",
  warning: "bg-warning text-on-warning",
  error: "bg-error text-on-error",
} as const;

export function StatCard({ label, value, icon, tone = "primary", hint }: StatCardProps) {
  return (
    <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
      <div className="h-1 bg-primary" />
      <div className="p-md">
        <div className="flex items-center justify-between mb-xs">
          <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            {label}
          </p>
          <span className={`w-9 h-9 rounded-full flex items-center justify-center ${TONES[tone]}`}>
            <MaterialIcon name={icon} className="text-[18px]" />
          </span>
        </div>
        <p className="font-headline-xl text-headline-xl text-primary">{value}</p>
        {hint && (
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-xs">{hint}</p>
        )}
      </div>
    </div>
  );
}
