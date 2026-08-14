import { ReportsView } from "@/components/reports-view";

export const dynamic = "force-dynamic";

export default function ReportsPage() {
  return (
    <div>
      <header className="max-w-3xl mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Reports
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Revenue, bookings, and status trends for your practice.
        </p>
      </header>
      <ReportsView />
    </div>
  );
}
