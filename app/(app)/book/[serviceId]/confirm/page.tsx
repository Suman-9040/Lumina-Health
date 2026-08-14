import { getService } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import { BookingForm } from "@/components/booking-form";
import { MaterialIcon } from "@/components/material-icon";
import Link from "next/link";
import { formatCurrency, formatDateLong, formatTime12 } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ serviceId: string }>;
  searchParams: Promise<{ date?: string; time?: string }>;
};

export default async function BookConfirmPage({ params, searchParams }: Props) {
  const { serviceId } = await params;
  const service = getService(serviceId);
  if (!service) notFound();

  const query = await searchParams;
  const date = query.date ?? "";
  const time = query.time ?? "";
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const validTime = /^\d{2}:\d{2}$/.test(time);

  if (!validDate || !validTime) {
    redirect(`/book/${serviceId}`);
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Link
        href={`/book/${serviceId}`}
        className="inline-flex items-center gap-xs text-primary font-label-md text-label-md hover:underline mb-md"
      >
        <MaterialIcon name="arrow_back" className="text-[16px]" />
        Back to scheduling
      </Link>

      <header className="mb-lg">
        <h1 className="font-headline-lg text-headline-lg text-primary mb-xs">
          Confirm your booking
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Review the details below, then add your contact information to
          finalize.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-sm mb-lg">
        <div className="md:col-span-3 bg-white border border-outline-variant rounded-lg shadow-sm p-md">
          <h2 className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant mb-sm">
            Booking summary
          </h2>
          <ul className="space-y-xs">
            <SummaryRow label="Service" value={service.name} />
            <SummaryRow label="Duration" value={`${service.durationMins} minutes`} />
            <SummaryRow label="Date" value={formatDateLong(date)} />
            <SummaryRow label="Time" value={formatTime12(time)} />
            <SummaryRow label="Price" value={formatCurrency(service.priceCents)} />
          </ul>
        </div>

        <div className="md:col-span-2">
          <BookingForm service={service} date={date} time={time} />
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-sm">
      <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        {label}
      </span>
      <span className="font-label-md text-label-md text-primary">{value}</span>
    </li>
  );
}
