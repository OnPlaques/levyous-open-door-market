import type { ReactNode } from "react";
import { Phone } from "lucide-react";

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
