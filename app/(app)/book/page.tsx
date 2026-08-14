import { listServices } from "@/lib/db";
import { ServiceCard } from "@/components/service-card";
import { MaterialIcon } from "@/components/material-icon";

export const dynamic = "force-dynamic";

export default async function BookPage() {
  const services = listServices();

  return (
    <div>
      <header className="max-w-3xl mx-auto mb-xl">
        <h1 className="font-headline-xl text-headline-xl text-primary mb-xs">
          Service Selection
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Choose a specialized healthcare service tailored to your personal
          wellness needs. Lumina Health provides precision care with
          professional reassurance.
        </p>
      </header>

      <div className="max-w-3xl mx-auto space-y-md">
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>

      <div className="max-w-3xl mx-auto mt-xl p-lg bg-surface-container rounded-xl border border-dashed border-outline flex items-center gap-md">
        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shrink-0">
          <MaterialIcon name="help" className="text-white" />
        </div>
        <div>
          <h4 className="font-label-md text-label-md text-primary uppercase">
            Unsure which service to pick?
          </h4>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Contact our patient concierge at 1-800-LUMINA for a free 5-minute
            guidance call to help you find the right specialist.
          </p>
        </div>
      </div>
    </div>
  );
}
