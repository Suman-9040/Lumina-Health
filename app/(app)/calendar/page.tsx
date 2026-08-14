import { CalendarView } from "@/components/calendar-view";

export const dynamic = "force-dynamic";

export default function CalendarPage() {
  return (
    <div>
      <header className="max-w-3xl mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Calendar
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          See every appointment across the month at a glance.
        </p>
      </header>
      <CalendarView />
    </div>
  );
}
