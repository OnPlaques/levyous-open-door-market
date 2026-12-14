import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Confirm } from "@/components/admin/Confirm";
import { LoadError, OwnerOnly, PageHeader } from "@/components/admin/Page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { createShop, deleteShop, shopsQueryOptions, updateShop, type Shop } from "@/data/shops";
import { recordsQueryOptions, type DailyRecord } from "@/data/records";
import { addDays, formatDay, nairobiToday } from "@/lib/dates";
import { ACCOUNTS, ACCOUNT_LABEL, shopNow } from "@/lib/daily-record";
import { formatKsh, parseMoney } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/app/shops")({
  component: () => (
    <OwnerOnly>
      <ShopsPage />
    </OwnerOnly>
  ),
});

/** What the shop holds now. It follows the workers' daily records after the owner's starting balances. */
function NowBalances({ shop, records }: { shop: Shop; records: DailyRecord[] }) {
  const now = shopNow(
    { cash: shop.openingCash, float: shop.openingFloat, till: shop.openingTill },
    records.filter((r) => r.shopId === shop.id),
  );
  const note =
    now.basis === "start"
      ? "Starting balances. No daily record yet."
      : now.basis === "closed"
        ? `After closing on ${formatDay(now.day ?? "")}`
        : `So far on ${formatDay(now.day ?? "")} (day not closed yet)`;
  return (
    <>
      <p className="mt-4 text-sm text-muted-foreground">{note}</p>
      <dl className="mt-1 grid grid-cols-3 gap-3">
        {ACCOUNTS.map((a) => (
          <div key={a}>
            <dt className="text-sm text-muted-foreground">{ACCOUNT_LABEL[a]}</dt>
            <dd className="font-medium tabular-nums">{formatKsh(now.balances[a])}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function ShopsPage() {
  const shops = useQuery(shopsQueryOptions);
  const records = useQuery(
    recordsQueryOptions({ shopId: null, from: addDays(nairobiToday(), -90), to: nairobiToday() }),
  );
  const [editing, setEditing] = useState<Shop | null>(null);
  const [adding, setAdding] = useState(false);
  const queryClient = useQueryClient();

  async function remove(shop: Shop) {
    const problem = await deleteShop(shop);
    if (problem) return void toast.error(problem);
    toast.success(`${shop.name} was deleted.`);
    await queryClient.invalidateQueries();
  }

  return (
    <>
      <PageHeader
        title="Shops"
        description="Your main shop and your branch shops."
        action={
          <Button className="h-11" onClick={() => setAdding(true)}>
            Add a shop
          </Button>
        }
      />
      {shops.isError ? (
        <LoadError onRetry={() => void shops.refetch()} />
      ) : (
        <ul className="space-y-4">
          {shops.isPending
            ? [0, 1, 2].map((i) => (
                <li key={i}>
                  <Skeleton className="h-40 w-full rounded-xl" />
                </li>
              ))
            : shops.data.map((shop) => (
                <li key={shop.id} className="rounded-xl border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold">{shop.name}</h2>
                      <p className="text-sm text-muted-foreground">
                        {shop.kind === "main" ? "Main shop" : "Branch shop"}
                        {shop.location ? ` · ${shop.location}` : ""}
                        {shop.phone ? ` · ${shop.phone}` : ""}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="h-11" onClick={() => setEditing(shop)}>
                        Edit
                      </Button>
                      {shop.kind === "branch" ? (
                        <Confirm
                          trigger={
                            <Button variant="outline" className="h-11 text-destructive">
                              Delete
                            </Button>
                          }
                          title={`Delete ${shop.name}?`}
                          description="This also deletes all of this shop's daily records, and its workers will have no shop. This cannot be undone."
                          confirmLabel="Delete the shop"
                          onConfirm={() => void remove(shop)}
                        />
                      ) : null}
                    </div>
                  </div>
                  <NowBalances shop={shop} records={records.data ?? []} />
                </li>
              ))}
        </ul>
      )}
      {editing ? <EditShopDialog shop={editing} onClose={() => setEditing(null)} /> : null}
      {adding ? (
        <EditShopDialog
          shop={null}
          sortOrder={(shops.data?.length ?? 0) + 1}
          onClose={() => setAdding(false)}
        />
      ) : null}
    </>
  );
}

function EditShopDialog({
  shop,
  sortOrder = 1,
  onClose,
}: {
  shop: Shop | null;
  sortOrder?: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(shop?.name ?? "");
  const [location, setLocation] = useState(shop?.location ?? "");
  const [phone, setPhone] = useState(shop?.phone ?? "");
  const [cash, setCash] = useState(String(shop?.openingCash ?? 0));
  const [float, setFloat] = useState(String(shop?.openingFloat ?? 0));
  const [till, setTill] = useState(String(shop?.openingTill ?? 0));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const openingCash = parseMoney(cash);
    const openingFloat = parseMoney(float);
    const openingTill = parseMoney(till);
    if (!name.trim()) return setError("Enter the shop name.");
    if (openingCash === null || openingFloat === null || openingTill === null) {
      return setError("Enter each starting balance as a number, 0 or more.");
    }
    setError(null);
    setSaving(true);
    const input = {
      name: name.trim(),
      location: location.trim(),
      phone: phone.trim(),
      openingCash,
      openingFloat,
      openingTill,
    };
    const problem = shop ? await updateShop(shop.id, input) : await createShop(input, sortOrder);
    setSaving(false);
    if (problem) return setError(problem);
    toast.success(shop ? "Shop saved." : "Shop added.");
    await queryClient.invalidateQueries({ queryKey: shopsQueryOptions.queryKey });
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{shop ? "Edit shop" : "Add a shop"}</DialogTitle>
          <DialogDescription>
            Starting balances are the money in the shop before its first daily record. After that
            the shop's figures follow the daily records by themselves.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="shop-name">Shop name</Label>
            <Input
              id="shop-name"
              className="h-12"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shop-location">Location</Label>
            <Input
              id="shop-location"
              className="h-12"
              maxLength={200}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shop-phone">Phone</Label>
            <Input
              id="shop-phone"
              type="tel"
              className="h-12"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["shop-cash", "Starting Cash (KSh)", cash, setCash],
                ["shop-float", "Starting Float (KSh)", float, setFloat],
                ["shop-till", "Starting Till (KSh)", till, setTill],
              ] as const
            ).map(([id, label, value, set]) => (
              <div key={id} className="space-y-1.5">
                <Label htmlFor={id}>{label}</Label>
                <Input
                  id={id}
                  inputMode="decimal"
                  className="h-12"
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              </div>
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : shop ? "Save shop" : "Add shop"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
