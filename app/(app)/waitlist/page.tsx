import { WaitlistManager } from "@/components/waitlist-manager";

export const dynamic = "force-dynamic";

export default function WaitlistPage() {
  return (
    <div>
      <header className="max-w-3xl mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Waitlist
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Track clients waiting for a slot and notify them when space frees up.
        </p>
      </header>
      <WaitlistManager />
    </div>
  );
}
