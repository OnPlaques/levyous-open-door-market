import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { LoadError } from "@/components/admin/Page";
import { RecordView } from "@/components/admin/RecordView";
import { WorkspaceGate } from "@/components/admin/WorkspaceGate";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { currentRecordQueryOptions, startRecord } from "@/data/records";
import { formatDay, nairobiToday } from "@/lib/dates";

/** Today's record for a worker's shop, behind the missed-days block. */
export function TodayRecord({
  shopId,
  shopName,
  focus,
}: {
  shopId: string;
  shopName: string;
  focus?: "stock" | "funds" | undefined;
}) {
  return (
    <WorkspaceGate shopId={shopId}>
      <TodayRecordInner shopId={shopId} shopName={shopName} focus={focus} />
    </WorkspaceGate>
  );
}

function TodayRecordInner({
  shopId,
  shopName,
  focus,
}: {
  shopId: string;
  shopName: string;
  focus?: "stock" | "funds" | undefined;
}) {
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
          Today's record has not been started. The opening balances come from the closing balances
          you submitted last time.
        </p>
        <Button
          className="mt-4 h-12 w-full text-base"
          disabled={starting}
          onClick={() => void start()}
        >
          {starting ? "Starting…" : "Start today's record"}
        </Button>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {record.status === "open" && record.date !== nairobiToday() ? (
        <p
          role="status"
          className="max-w-3xl rounded-xl border border-destructive/40 bg-card p-4 text-sm"
        >
          This is {formatDay(record.date)}, an earlier day that was not submitted. Finish and submit
          it first. Then you can start today's record.
        </p>
      ) : null}
      <RecordView record={record} shopName={shopName} canEdit isAdmin={false} focus={focus} />
    </div>
  );
}
