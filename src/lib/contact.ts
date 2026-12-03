import { STORE } from "@/config/store";

export function getWhatsAppUrl(message: string) {
  const recipient = STORE.whatsappNumber ? `/${STORE.whatsappNumber}` : "/";
  return `https://wa.me${recipient}?text=${encodeURIComponent(message)}`;
}

export function getPhoneUrl() {
  return STORE.phoneHref ? `tel:${STORE.phoneHref}` : null;
}
