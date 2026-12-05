import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { LoadError, PageHeader } from "@/components/admin/Page";
import { RecordView } from "@/components/admin/RecordView";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { currentRecordQueryOptions, startRecord } from "@/data/records";
import { useMe } from "@/data/session";
import { formatDay, nairobiToday } from "@/lib/dates";

export const Route = createFileRoute("/_authenticated/app/record")({
  component: TodayPage,
});

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="max-w-xl rounded-xl border bg-card p-5">
      <p className="font-medium">{title}</p>
      <div className="mt-1 text-muted-foreground">{children}</div>
    </section>
  );
}

function TodayPage() {
  const me = useMe();
  return (
    <>
      <PageHeader
        title="Today's record"
        description="Write down what was bought and the real closing balances, then submit the day."
      />
      {me.role === "admin" ? (
        <Notice title="This screen is for shop workers.">
          <Link to="/app/records" className="font-medium text-primary underline">
            Open Daily Records
          </Link>{" "}
          to see every shop's days.
        </Notice>
      ) : !me.shopId ? (
        <Notice title="You are not assigned to a shop yet.">Ask the owner to assign you to your shop.</Notice>
      ) : (
        <TodayRecord shopId={me.shopId} shopName={me.shopName ?? "Your shop"} />
      )}
    </>
  );
}

function TodayRecord({ shopId, shopName }: { shopId: string; shopName: string }) {
  const queryClient = useQueryClient();
  const current = useQuery(currentRecordQueryOptions(shopId));
  const [starting, setStarting] = useState(false);

  async function start() {
    setStarting(true);
    const result = await startRecord(shopId);
    setStarting(false);
    if (!result.ok) return void toast.error(result.error);
    await queryClient.invalidateQueries({ queryKey: ["records"] });
  }

  if (current.isError) return <LoadError onRetry={() => void current.refetch()} />;
  if (current.isPending) return <Skeleton className="h-64 w-full max-w-3xl rounded-xl" />;

  const record = current.data;
  if (!record) {
    return (
      <section className="max-w-xl rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">{shopName}</p>
        <p className="font-medium">{formatDay(nairobiToday())}</p>
        <p className="mt-2 text-muted-foreground">
          Today's record has not been started. The opening balances come from the closing balances you
          submitted last time.
        </p>
        <Button className="mt-4 h-12 w-full text-base" disabled={starting} onClick={() => void start()}>
          {starting ? "Starting…" : "Start today's record"}
        </Button>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {record.status === "open" && record.date !== nairobiToday() ? (
        <p role="status" className="max-w-3xl rounded-xl border border-destructive/40 bg-card p-4 text-sm">
          This is {formatDay(record.date)}, an earlier day that was not submitted. Finish and submit it
          first. Then you can start today's record.
        </p>
      ) : null}
      <RecordView record={record} shopName={shopName} canEdit isAdmin={false} />
    </div>
  );
}
