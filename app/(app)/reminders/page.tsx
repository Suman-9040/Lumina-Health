import { RemindersManager } from "@/components/reminders-manager";

export const dynamic = "force-dynamic";

export default function RemindersPage() {
  return (
    <div>
      <header className="max-w-3xl mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Reminders
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Track appointment reminders sent to clients.
        </p>
      </header>
      <RemindersManager />
    </div>
  );
}
