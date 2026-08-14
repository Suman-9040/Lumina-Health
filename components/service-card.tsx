import Link from "next/link";
import { MaterialIcon } from "@/components/material-icon";
import type { Service } from "@/lib/types";
import { formatCurrency } from "@/lib/format";

type ServiceCardProps = {
  service: Service;
};

export function ServiceCard({ service }: ServiceCardProps) {
  const icon = service.isVirtual ? "videocam" : service.icon;

  return (
    <div className="group flex flex-col md:flex-row items-start md:items-center justify-between p-md bg-white border border-outline-variant rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
      <div className="flex-1 pr-md">
        <div className="flex items-center gap-xs mb-xs">
          {service.popular && (
            <span className="px-xs py-[2px] bg-secondary-container text-on-secondary-container font-label-sm text-[10px] rounded uppercase font-bold tracking-tighter">
              Most Popular
            </span>
          )}
          <h3 className="font-headline-md text-headline-md text-primary">
            {service.name}
          </h3>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant mb-md md:mb-0">
          {service.description}
        </p>
      </div>
      <div className="flex flex-row md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-md pt-md md:pt-0 border-t md:border-t-0 border-outline-variant">
        <div className="text-right">
          <div className="flex items-center md:justify-end gap-xs text-on-surface-variant font-label-sm mb-1">
            <MaterialIcon name={icon} className="text-[16px]" />
            {service.durationMins} mins
          </div>
          <div className="font-headline-md text-headline-md text-primary">
            {formatCurrency(service.priceCents)}
          </div>
        </div>
        <Link
          href={`/book/${service.id}`}
          className="bg-primary text-white font-label-md text-label-md px-lg py-sm rounded-full hover:bg-primary-container transition-transform active:scale-95"
        >
          Select
        </Link>
      </div>
    </div>
  );
}
