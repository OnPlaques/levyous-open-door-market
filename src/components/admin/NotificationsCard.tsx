import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  disablePush,
  enablePush,
  pushStatus,
  testPush,
  type PushStatus,
} from "@/data/notifications";

const NOTE: Partial<Record<PushStatus, string>> = {
  unsupported: "This browser cannot show notifications. Try Chrome on your phone.",
  "needs-install": "On iPhone: tap Share, then Add to Home Screen, and open Levyous from there.",
  blocked: "Notifications are blocked. Allow them for this site in your browser settings.",
};

/** The owner's switch for phone notifications about shop activity and the nightly Eagle's Eye. */
export function NotificationsCard() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void pushStatus().then(setStatus);
  }, []);

  async function turnOn() {
    setBusy(true);
    try {
      const problem = await enablePush();
      if (problem) toast.error(problem);
      else toast.success("Notifications are on for this phone.");
    } catch {
      toast.error("We could not turn notifications on. Please try again.");
    }
    setStatus(await pushStatus());
    setBusy(false);
  }

  async function turnOff() {
    setBusy(true);
    try {
      await disablePush();
      toast.success("Notifications are off for this phone.");
    } catch {
      toast.error("We could not turn them off. Please try again.");
    }
    setStatus(await pushStatus());
    setBusy(false);
  }

  async function sendTest() {
    setBusy(true);
    try {
      const sent = await testPush();
      if (sent > 0) toast.success("Sent. It should appear on your phone now.");
      else toast.error("Nothing was sent. Turn notifications on first.");
    } catch {
      toast.error("We could not send the test. Please try again.");
    }
    setBusy(false);
  }

  if (!status) return null;
  const note = NOTE[status];

  return (
    <section aria-labelledby="notify-heading" className="mb-10">
      <h2 id="notify-heading" className="mb-3 font-display text-lg font-semibold">
        Phone notifications
      </h2>
      {note ? <p className="mb-3 text-sm text-muted-foreground">{note}</p> : null}
      {status === "on" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-11"
            disabled={busy}
            onClick={() => void sendTest()}
          >
            <Bell className="mr-1 size-4" /> Send a test
          </Button>
          <Button variant="ghost" className="h-11" disabled={busy} onClick={() => void turnOff()}>
            <BellOff className="mr-1 size-4" /> Turn off
          </Button>
        </div>
      ) : status === "off" ? (
        <Button className="h-11" disabled={busy} onClick={() => void turnOn()}>
          <Bell className="mr-1 size-4" /> {busy ? "Turning on…" : "Turn on notifications"}
        </Button>
      ) : null}
    </section>
  );
}
