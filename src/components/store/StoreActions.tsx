import type { ReactNode } from "react";
import { ArrowUpRight, Phone } from "lucide-react";

import { STORE } from "@/config/store";
import { getPhoneUrl, getWhatsAppUrl } from "@/lib/contact";

export function WhatsAppLink({
  message,
  className,
  children,
  ariaLabel,
}: {
  message: string;
  className: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  return (
    <a
      href={getWhatsAppUrl(message)}
      target="_blank"
      rel="noreferrer"
      className={className}
      aria-label={ariaLabel}
    >
      {children}
    </a>
  );
}

export function CallLink({ className, children }: { className: string; children: ReactNode }) {
  const phoneUrl = getPhoneUrl();
  if (!phoneUrl) {
    return (
      <button className={className} type="button" disabled title="Shop phone number still needed">
        <Phone aria-hidden="true" />
        {children}
      </button>
    );
  }
  return (
    <a href={phoneUrl} className={className}>
      <Phone aria-hidden="true" />
      {children}
    </a>
  );
}

export function DirectionsLink({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <a href={STORE.googleMapsUrl} target="_blank" rel="noreferrer" className={className}>
      {children}
      <ArrowUpRight aria-hidden="true" />
    </a>
  );
}
