import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { LoadError, OwnerOnly, PageHeader } from "@/components/admin/Page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  approvalsQueryOptions,
  countWords,
  decideOwnerSend,
  decideUnlock,
  type SendRow,
  type UnlockRow2,
} from "@/data/workflow";
import { ACCOUNT_LABEL } from "@/lib/daily-record";
import { formatDateTime } from "@/lib/dates";
import { formatKsh } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/app/approvals")({
  component: () => (
    <OwnerOnly>
      <ApprovalsPage />
    </OwnerOnly>
  ),
});

function ApprovalsPage() {
  const q = useQuery(approvalsQueryOptions);
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["approvals"] });

  return (
    <>
      <PageHeader
        title="Approvals"
        description="Notes from blocked workers, and money your workers say they sent you."
      />
      {q.isError ? (
        <LoadError onRetry={() => void q.refetch()} />
      ) : q.isPending ? (
        <Skeleton className="h-48 w-full max-w-3xl rounded-xl" />
      ) : (
        <div className="max-w-3xl space-y-10">
          <Section title="Money sent to you">
            {q.data.sends.length === 0 ? (
              <Empty>Nothing sent yet.</Empty>
            ) : (
              q.data.sends.map((s) => <SendCard key={s.id} send={s} onChanged={refresh} />)
            )}
          </Section>
          <Section title="Notes from blocked workers">
            {q.data.requests.length === 0 ? (
              <Empty>No notes yet.</Empty>
            ) : (
              q.data.requests.map((r) => <NoteCard key={r.id} request={r} onChanged={refresh} />)
            )}
          </Section>
        </div>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-lg font-semibold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: string }) {
  return <p className="rounded-xl border bg-card p-5 text-muted-foreground">{children}</p>;
}

const BADGE: Record<string, string> = {
  pending: "bg-accent/40",
  confirmed: "bg-primary/10 text-primary",
  approved: "bg-primary/10 text-primary",
  rejected: "bg-destructive/10 text-destructive",
};

function Badge({ status, labels }: { status: string; labels: Record<string, string> }) {
  return (
    <span className={`rounded-full px-3 py-1 text-sm font-medium ${BADGE[status] ?? ""}`}>
      {labels[status] ?? status}
    </span>
  );
}

function SendCard({ send, onChanged }: { send: SendRow; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  async function decide(status: "confirmed" | "rejected") {
    setBusy(true);
    const failed = await decideOwnerSend(send.id, status, "");
    setBusy(false);
    if (failed) return void toast.error(failed);
    toast.success(status === "confirmed" ? "Marked as received." : "Marked as not received.");
    await onChanged();
  }
  return (
    <article className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {send.workerName} · {send.shopName}
          </p>
          <p className="text-sm text-muted-foreground">
            {formatDateTime(send.createdAt)} · from {ACCOUNT_LABEL[send.source]}
            {send.method ? ` · ${send.method}` : ""}
          </p>
          {send.note ? <p className="mt-1 text-sm">{send.note}</p> : null}
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums">{formatKsh(send.amount)}</p>
          <Badge
            status={send.status}
            labels={{ pending: "Waiting", confirmed: "Received", rejected: "Not received" }}
          />
        </div>
      </div>
      {send.status === "pending" ? (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button className="h-11 flex-1" disabled={busy} onClick={() => void decide("confirmed")}>
            I received it
          </Button>
          <Button
            variant="outline"
            className="h-11 flex-1"
            disabled={busy}
            onClick={() => void decide("rejected")}
          >
            I did not receive it
          </Button>
        </div>
      ) : null}
    </article>
  );
}

function NoteCard({ request, onChanged }: { request: UnlockRow2; onChanged: () => Promise<void> }) {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  async function decide(status: "approved" | "rejected") {
    setBusy(true);
    const failed = await decideUnlock(request.id, status, reply);
    setBusy(false);
    if (failed) return void toast.error(failed);
    toast.success(status === "approved" ? "Workspace opened." : "The block stays on.");
    await onChanged();
  }
  return (
    <article className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {request.workerName} · {request.shopName}
          </p>
          <p className="text-sm text-muted-foreground">
            {formatDateTime(request.createdAt)} · {countWords(request.note)} words
          </p>
        </div>
        <Badge
          status={request.status}
          labels={{ pending: "Waiting", approved: "Workspace opened", rejected: "Block kept" }}
        />
      </div>
      <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted p-4 text-sm leading-relaxed">
        {request.note}
      </p>
      {request.status === "pending" ? (
        <div className="mt-4 space-y-3">
          <Input
            aria-label="Message to the worker (optional)"
            placeholder="Message to the worker (optional)"
            className="h-12"
            maxLength={300}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="h-11 flex-1" disabled={busy} onClick={() => void decide("approved")}>
              Open the workspace
            </Button>
            <Button
              variant="outline"
              className="h-11 flex-1"
              disabled={busy}
              onClick={() => void decide("rejected")}
            >
              Keep the block on
            </Button>
          </div>
        </div>
      ) : request.adminReply ? (
        <p className="mt-3 text-sm text-muted-foreground">Your message: {request.adminReply}</p>
      ) : null}
    </article>
  );
}
