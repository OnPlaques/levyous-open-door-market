import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { toast } from "sonner";

import { SELECT_CLASS } from "@/components/admin/Confirm";
import { LoadError, OwnerOnly, PageHeader } from "@/components/admin/Page";
import { RecordView } from "@/components/admin/RecordView";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { eagleEyeQueryOptions, reviewFlag, SCAN_DAYS } from "@/data/eagle-eye";
import { recordQueryOptions } from "@/data/records";
import { formatDay } from "@/lib/dates";
import type { ReviewedFlag, Severity, Verdict } from "@/lib/eagle-eye";

export const Route = createFileRoute("/_authenticated/app/eagle-eye")({
  component: () => (
    <OwnerOnly>
      <EagleEyePage />
    </OwnerOnly>
  ),
});

const SEVERITY: Record<Severity, { label: string; dot: string }> = {
  high: { label: "Needs a look", dot: "bg-destructive" },
  medium: { label: "Worth a check", dot: "bg-[#c96b35]" },
  low: { label: "For your information", dot: "bg-muted-foreground" },
};

const TABS = [
  { key: "open", label: "To check" },
  { key: "wrong", label: "Looks wrong" },
  { key: "normal", label: "Marked normal" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const tabOf = (flag: ReviewedFlag): TabKey => flag.verdict ?? "open";

function EagleEyePage() {
  const queryClient = useQueryClient();
  const scan = useQuery(eagleEyeQueryOptions);
  const [tab, setTab] = useState<TabKey>("open");
  const [shopId, setShopId] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [viewing, setViewing] = useState<ReviewedFlag | null>(null);

  const flags = useMemo(
    () => (scan.data?.flags ?? []).filter((flag) => !shopId || flag.shopId === shopId),
    [scan.data, shopId],
  );
  const counts = useMemo(() => {
    const result: Record<TabKey, number> = { open: 0, wrong: 0, normal: 0 };
    for (const flag of flags) result[tabOf(flag)] += 1;
    return result;
  }, [flags]);
  const shown = flags.filter((flag) => tabOf(flag) === tab);
  const shopNames = scan.data?.shopNames ?? {};

  async function answer(flag: ReviewedFlag, verdict: Verdict | null) {
    setBusyKey(flag.key);
    const problem = await reviewFlag(flag.key, verdict);
    setBusyKey(null);
    if (problem) return void toast.error(problem);
    await queryClient.invalidateQueries({ queryKey: ["eagle-eye"] });
  }

  return (
    <>
      <PageHeader
        title="Eagle's Eye"
        action={
          <Button variant="outline" onClick={() => void scan.refetch()} disabled={scan.isFetching}>
            {scan.isFetching ? "Looking…" : "Look again"}
          </Button>
        }
      />
      <p className="mb-5 flex max-w-3xl items-start gap-2 text-muted-foreground">
        <Eye className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          Eagle&apos;s Eye checks every shop&apos;s last {SCAN_DAYS} days and points out what looks
          unusual. It only looks. It never changes a record.
        </span>
      </p>

      {scan.data && !scan.data.reviewsReady ? (
        <p role="status" className="mb-5 max-w-3xl rounded-xl border bg-card p-4 text-sm">
          Marking a flag as normal is not switched on yet. The flags below still work.
        </p>
      ) : null}

      <div className="mb-5 grid max-w-3xl gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="eagle-shop">Shop</Label>
          <select
            id="eagle-shop"
            className={SELECT_CLASS}
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
          >
            <option value="">All shops</option>
            {Object.entries(shopNames).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            aria-pressed={tab === t.key}
            className={
              "rounded-full border px-4 py-2 text-sm font-semibold transition-colors " +
              (tab === t.key
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted")
            }
          >
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>

      {scan.isError ? (
        <LoadError onRetry={() => void scan.refetch()} />
      ) : scan.isPending ? (
        <div className="max-w-3xl space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : shown.length === 0 ? (
        <p className="max-w-3xl rounded-xl border bg-card p-5 text-muted-foreground">
          {tab === "open"
            ? "All clear. Eagle's Eye found nothing that needs a look in the last " +
              SCAN_DAYS +
              " days."
            : "Nothing here."}
        </p>
      ) : (
        <ul className="max-w-3xl divide-y rounded-xl border bg-card">
          {shown.map((flag) => (
            <li key={flag.key} className="flex gap-3 p-4">
              <span
                className={`mt-2 size-2.5 shrink-0 rounded-full ${SEVERITY[flag.severity].dot}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {shopNames[flag.shopId] ?? "A shop"} · {formatDay(flag.date)} ·{" "}
                  {SEVERITY[flag.severity].label}
                </p>
                <p className="font-semibold leading-snug">{flag.title}</p>
                <p className="leading-snug text-muted-foreground">{flag.detail}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  {flag.recordId ? (
                    <Button variant="outline" className="h-10" onClick={() => setViewing(flag)}>
                      Open the day
                    </Button>
                  ) : null}
                  {scan.data?.reviewsReady ? (
                    flag.verdict === null ? (
                      <>
                        <Button
                          variant="outline"
                          className="h-10"
                          disabled={busyKey === flag.key}
                          onClick={() => void answer(flag, "normal")}
                        >
                          This is normal
                        </Button>
                        <Button
                          variant="outline"
                          className="h-10 text-destructive"
                          disabled={busyKey === flag.key}
                          onClick={() => void answer(flag, "wrong")}
                        >
                          Looks wrong
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        className="h-10"
                        disabled={busyKey === flag.key}
                        onClick={() => void answer(flag, null)}
                      >
                        Move back to “To check”
                      </Button>
                    )
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {viewing?.recordId ? (
        <DayDialog
          recordId={viewing.recordId}
          shopName={shopNames[viewing.shopId] ?? "Shop"}
          onClose={() => setViewing(null)}
        />
      ) : null}
    </>
  );
}

function DayDialog({
  recordId,
  shopName,
  onClose,
}: {
  recordId: string;
  shopName: string;
  onClose: () => void;
}) {
  const record = useQuery(recordQueryOptions(recordId));
  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90svh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{shopName}</DialogTitle>
        </DialogHeader>
        {record.isError ? (
          <LoadError onRetry={() => void record.refetch()} />
        ) : record.isPending ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : !record.data ? (
          <p className="text-muted-foreground">This record could not be found.</p>
        ) : (
          <RecordView record={record.data} shopName={shopName} canEdit isAdmin />
        )}
      </DialogContent>
    </Dialog>
  );
}
