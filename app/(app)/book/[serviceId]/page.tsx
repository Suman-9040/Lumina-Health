import { getService, localDateString } from "@/lib/db";
import { notFound } from "next/navigation";
import { SchedulePicker } from "@/components/schedule-picker";
import { MaterialIcon } from "@/components/material-icon";
import Link from "next/link";
import { formatCurrency } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ serviceId: string }>;
};

export default async function BookSchedulePage({ params }: Props) {
  const { serviceId } = await params;
  const service = getService(serviceId);
  if (!service) notFound();

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href="/book"
        className="inline-flex items-center gap-xs text-primary font-label-md text-label-md hover:underline mb-md"
      >
        <MaterialIcon name="arrow_back" className="text-[16px]" />
        All services
      </Link>

      <header className="mb-lg">
        <h1 className="font-headline-lg text-headline-lg text-primary mb-xs">
          {service.name}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
          {service.description}
        </p>
      </header>

      <div className="flex flex-wrap gap-sm mb-lg">
        <div className="flex items-center gap-xs px-sm py-xs bg-secondary-container text-on-secondary-container rounded-full font-label-sm text-label-sm">
          <MaterialIcon name={service.isVirtual ? "videocam" : service.icon} className="text-[16px]" />
          {service.durationMins} mins
        </div>
        <div className="flex items-center gap-xs px-sm py-xs bg-secondary-container text-on-secondary-container rounded-full font-label-sm text-label-sm">
          <MaterialIcon name="payments" className="text-[16px]" />
          {formatCurrency(service.priceCents)}
        </div>
        {service.isVirtual && (
          <div className="flex items-center gap-xs px-sm py-xs bg-accent text-on-accent rounded-full font-label-sm text-label-sm">
            <MaterialIcon name="wifi" className="text-[16px]" />
            Virtual visit
          </div>
        )}
      </div>

      <SchedulePicker service={service} initialDate={localDateString(new Date())} />
    </div>
  );
}
