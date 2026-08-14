import { ClientsManager } from "@/components/clients-manager";

export const dynamic = "force-dynamic";

export default function ClientsPage() {
  return (
    <div>
      <header className="max-w-3xl mb-lg">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Clients
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Manage your client directory, contact details, and visit history.
        </p>
      </header>
      <ClientsManager />
    </div>
  );
}
