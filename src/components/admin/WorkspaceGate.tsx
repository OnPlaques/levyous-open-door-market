import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  countWords,
  MIN_NOTE_WORDS,
  sendUnlockNote,
  workspaceQueryOptions,
  type WorkspaceStatus,
} from "@/data/workflow";

/** Shows a worker's pages normally, or the blocked screen with the unlock note form. */
export function WorkspaceGate({ shopId, children }: { shopId: string; children: ReactNode }) {
  const status = useQuery(workspaceQueryOptions(shopId));
  if (status.isPending) return <Skeleton className="h-40 w-full max-w-xl rounded-xl" />;
  if (!status.data?.blocked) return <>{children}</>;
  return <BlockedScreen shopId={shopId} status={status.data} />;
}

function BlockedScreen({ shopId, status }: { shopId: string; status: WorkspaceStatus }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const words = countWords(note);
  const waiting = status.latest?.status === "pending";
  const rejected = status.latest?.status === "rejected";

  async function send() {
    setSending(true);
    const failed = await sendUnlockNote(shopId, note);
    setSending(false);
    if (failed) return setError(failed);
    setError(null);
    setNote("");
    toast.success("Note sent to the owner.");
    await queryClient.invalidateQueries({ queryKey: ["workspace", shopId] });
  }

  return (
    <section className="max-w-2xl space-y-4 rounded-xl border border-destructive/40 bg-card p-5">
      <div className="flex items-start gap-3">
        <Lock className="mt-1 size-6 shrink-0 text-destructive" aria-hidden="true" />
        <div>
          <h2 className="font-display text-lg font-semibold">Your workspace is blocked</h2>
          <p className="mt-1 text-muted-foreground">
            The figures were not entered on {status.missedDays} days this week. To open your
            workspace again, write a note of at least {MIN_NOTE_WORDS} words explaining why. The
            owner will read it and decide.
          </p>
        </div>
      </div>

      {waiting ? (
        <p role="status" className="rounded-lg bg-secondary p-4 font-medium">
          Your note was sent. Waiting for the owner to read it.
        </p>
      ) : (
        <div className="space-y-3">
          {rejected ? (
            <p role="status" className="rounded-lg border border-destructive/40 p-4 text-sm">
              The owner kept the block on.
              {status.latest?.adminReply ? ` They said: "${status.latest.adminReply}"` : ""} You can
              write a new note.
            </p>
          ) : null}
          <label htmlFor="unlock-note" className="block text-sm font-medium">
            Why were the figures not entered?
          </label>
          <textarea
            id="unlock-note"
            rows={10}
            className="w-full rounded-lg border bg-background p-3 text-base"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <p
            className={`text-sm tabular-nums ${words >= MIN_NOTE_WORDS ? "text-primary" : "text-muted-foreground"}`}
          >
            {words} of {MIN_NOTE_WORDS} words
          </p>
          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          <Button
            className="h-12 w-full text-base"
            disabled={sending || words < MIN_NOTE_WORDS}
            onClick={() => void send()}
          >
            {sending ? "Sending…" : "Send note to the owner"}
          </Button>
        </div>
      )}
    </section>
  );
}
