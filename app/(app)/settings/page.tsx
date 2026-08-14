import { SettingsManager } from "@/components/settings-manager";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <div>
      <header className="max-w-3xl mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Business hours
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Set when your clinic is open and which days you take off.
        </p>
      </header>
      <SettingsManager />
    </div>
  );
}
