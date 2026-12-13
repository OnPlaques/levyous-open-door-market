import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight } from "lucide-react";

import { SELECT_CLASS } from "@/components/admin/Confirm";
import { LoadError, PageHeader } from "@/components/admin/Page";
import { RecordView } from "@/components/admin/RecordView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { recordQueryOptions, recordsQueryOptions, type DailyRecord } from "@/data/records";
import { useMe } from "@/data/session";
import { shopsQueryOptions } from "@/data/shops";
import { summariseDay } from "@/lib/daily-record";
import { addDays, formatDay, isDay, nairobiToday } from "@/lib/dates";
import { formatKsh } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/app/records")({
  component: RecordsPage,
});

function RecordsPage() {
  const me = useMe();
  const isAdmin = me.role === "admin";
  const [selected, setSelected] = useState<string | null>(null);
  const [shopId, setShopId] = useState("");
  const [to, setTo] = useState(nairobiToday());
  const [from, setFrom] = useState(addDays(nairobiToday(), -30));

  const shops = useQuery(shopsQueryOptions);
  const validRange = isDay(from) && isDay(to) && from <= to;
  const filter = {
    shopId: isAdmin ? shopId || null : me.shopId,
    from: validRange ? from : addDays(nairobiToday(), -30),
    to: validRange ? to : nairobiToday(),
  };
  const records = useQuery(recordsQueryOptions(filter));
  const shopName = useMemo(() => {
    const names = new Map((shops.data ?? []).map((shop) => [shop.id, shop.name]));
    return (id: string) => names.get(id) ?? (id === me.shopId ? (me.shopName ?? "Shop") : "Shop");
  }, [shops.data, me.shopId, me.shopName]);

  return (
    <>
      <PageHeader
        title={isAdmin ? "Daily records" : "Past records"}
        description={
          isAdmin
            ? "Every shop's days: purchases, receipts, closing balances and takings."
            : "Your shop's earlier days. Open one to see what was recorded."
        }
      />
      {selected ? (
        <Detail
          id={selected}
          isAdmin={isAdmin}
          shopName={shopName}
          onBack={() => setSelected(null)}
        />
      ) : (
        <>
          <div className="mb-5 grid max-w-3xl gap-4 sm:grid-cols-3">
            {isAdmin ? (
              <div className="space-y-1.5">
                <Label htmlFor="rec-shop">Shop</Label>
                <select
                  id="rec-shop"
                  className={SELECT_CLASS}
                  value={shopId}
                  onChange={(e) => setShopId(e.target.value)}
                >
                  <option value="">All shops</option>
                  {(shops.data ?? []).map((shop) => (
                    <option key={shop.id} value={shop.id}>
                      {shop.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="rec-from">From</Label>
              <Input
                id="rec-from"
                type="date"
                className="h-12"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-to">To</Label>
              <Input
                id="rec-to"
                type="date"
                className="h-12"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
          </div>
          {!validRange ? (
            <p role="alert" className="mb-4 text-sm font-medium text-destructive">
              Choose a start date that is on or before the end date.
            </p>
          ) : null}
          {records.isError ? (
            <LoadError onRetry={() => void records.refetch()} />
          ) : records.isPending ? (
            <Skeleton className="h-40 w-full max-w-3xl rounded-xl" />
          ) : records.data.length === 0 ? (
            <p className="max-w-3xl rounded-xl border bg-card p-5 text-muted-foreground">
              No records between these dates.
            </p>
          ) : (
            <ul className="max-w-3xl divide-y rounded-xl border bg-card">
              {records.data.map((record) => (
                <li key={record.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-muted/50"
                    onClick={() => setSelected(record.id)}
                  >
                    <RecordLine
                      record={record}
                      showShop={isAdmin}
                      shopName={shopName(record.shopId)}
                    />
                    <ChevronRight
                      className="size-5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function RecordLine({
  record,
  showShop,
  shopName,
}: {
  record: DailyRecord;
  showShop: boolean;
  shopName: string;
}) {
  const summary = summariseDay({
    opening: record.opening,
    closing: record.closing,
    purchases: record.purchases,
    transfers: record.transfers,
    ownerSends: record.ownerSends
      .filter((s) => s.status !== "rejected")
      .map((s) => ({ amount: s.amount, paidFrom: s.source })),
  });
  return (
    <div className="min-w-0">
      <p className="font-medium">
        {formatDay(record.date)}
        {showShop ? <span className="text-muted-foreground"> · {shopName}</span> : null}
      </p>
      <p className="text-sm text-muted-foreground">
        {record.status === "submitted" ? "Submitted" : "Not submitted"} · bought{" "}
        {formatKsh(summary.purchasesTotal)}
        {summary.impliedTakings !== null ? ` · takings ${formatKsh(summary.impliedTakings)}` : ""}
      </p>
    </div>
  );
}

function Detail({
  id,
  isAdmin,
  shopName,
  onBack,
}: {
  id: string;
  isAdmin: boolean;
  shopName: (shopId: string) => string;
  onBack: () => void;
}) {
  const record = useQuery(recordQueryOptions(id));
  return (
    <div className="space-y-4">
      <Button variant="outline" className="h-11" onClick={onBack}>
        <ArrowLeft className="mr-1 size-4" /> Back to the list
      </Button>
      {record.isError ? (
        <LoadError onRetry={() => void record.refetch()} />
      ) : record.isPending ? (
        <Skeleton className="h-64 w-full max-w-3xl rounded-xl" />
      ) : !record.data ? (
        <p className="text-muted-foreground">This record could not be found.</p>
      ) : (
        <RecordView
          record={record.data}
          shopName={shopName(record.data.shopId)}
          canEdit
          isAdmin={isAdmin}
        />
      )}
    </div>
  );
}
