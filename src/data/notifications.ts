// Turning phone notifications on and off for the owner.
import type { SupabaseClient } from "@supabase/supabase-js";

import { getPushKey, sendTestPush } from "@/data/push.functions";
import { localAuth } from "@/data/session";
import { supabase } from "@/integrations/supabase/client";
import { fromBase64Url, toBase64Url } from "@/lib/web-push";

const db = supabase as unknown as SupabaseClient;

export type PushStatus =
  | "unsupported" // this browser cannot show notifications
  | "needs-install" // iPhone: the app must be added to the Home Screen first
  | "blocked" // the owner said "Block" in the browser
  | "off"
  | "on";

function isIphone(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function installedAsApp(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export async function pushStatus(): Promise<PushStatus> {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return isIphone() && !installedAsApp() ? "needs-install" : "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager.getSubscription();
    return subscription && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "off";
  }
}

/** Asks permission, subscribes this phone and saves it. Returns a problem, or null when it worked. */
export async function enablePush(): Promise<string | null> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "This phone or browser cannot show notifications.";
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted")
    return "Notifications were not allowed. Allow them in your browser settings.";

  const { key } = await getPushKey();
  if (!key) return "Only the owner can turn notifications on.";

  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: fromBase64Url(key),
    }));
  const json = subscription.toJSON();
  const p256dh =
    json.keys?.["p256dh"] ?? toBase64Url(subscription.getKey("p256dh") ?? new ArrayBuffer(0));
  const auth =
    json.keys?.["auth"] ?? toBase64Url(subscription.getKey("auth") ?? new ArrayBuffer(0));

  const auth0 = await localAuth();
  if (!auth0.user) return "Please sign in again.";
  await db.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  const { error } = await db
    .from("push_subscriptions")
    .insert({ user_id: auth0.user.id, endpoint: subscription.endpoint, p256dh, auth });
  return error ? "We could not save this phone. Please try again." : null;
}

export async function disablePush(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await db.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  await subscription.unsubscribe();
}

export async function testPush(): Promise<number> {
  return (await sendTestPush()).sent;
}
