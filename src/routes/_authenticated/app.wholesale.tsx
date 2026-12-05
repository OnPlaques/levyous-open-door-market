import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import {
  addItem,
  catalogueQueryOptions,
  deleteItem,
  publishCatalogue,
  setItemAvailable,
  setSectionVisible,
  updateItem,
  type CatalogueItem,
} from "@/data/catalogue";
import { formatKsh, parseMoney } from "@/lib/money";

const SECTION = "wholesale" as const;

export const Route = createFileRoute("/_authenticated/app/wholesale")({
  component: () => (
    <OwnerOnly>
      <WholesalePage />
    </OwnerOnly>
  ),
});

const compare = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base", numeric: true });

function WholesalePage() {
  const queryClient = useQueryClient();
  const catalogue = useQuery(catalogueQueryOptions(SECTION));
  const [editing, setEditing] = useState<CatalogueItem | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, CatalogueItem[]>();
    for (const item of catalogue.data?.items ?? []) {
      const type = item.category.trim() || "Other";
      map.set(type, [...(map.get(type) ?? []), item]);
    }
    return [...map.entries()]
      .sort(([a], [b]) => compare(a, b))
      .map(([type, items]) => ({
        type,
        items: [...items].sort((a, b) => compare(a.name, b.name) || compare(a.unit, b.unit)),
      }));
  }, [catalogue.data]);

  const types = useMemo(() => groups.map((group) => group.type), [groups]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["catalogue", SECTION] });

  async function toggleAvailable(item: CatalogueItem, available: boolean) {
    setBusyId(item.id);
    const problem = await setItemAvailable(item.id, available);
    setBusyId(null);
    if (problem) return toast.error(problem);
    await refresh();
  }

  async function remove(item: CatalogueItem) {
    const problem = await deleteItem(item.id);
    if (problem) return toast.error(problem);
    toast.success("Product removed.");
    await refresh();
  }

  async function toggleVisible(visible: boolean) {
    const problem = await setSectionVisible(SECTION, visible);
    if (problem) return toast.error(problem);
    await refresh();
  }

  async function publish() {
    setPublishing(true);
    const problem = await publishCatalogue(SECTION);
    setPublishing(false);
    if (problem) return toast.error(problem);
    toast.success("Published. The website now shows these products.");
    await refresh();
    await queryClient.invalidateQueries({ queryKey: ["published-catalogue"] });
  }

  return (
    <>
      <PageHeader
        title="Wholesale products"
        description="Add what you sell in bulk, set the price, and tick which products are available. Customers can only add available products."
        action={
          <Button className="h-11" onClick={() => setEditing("new")}>
            <Plus className="mr-1 size-5" /> Add product
          </Button>
        }
      />

      {catalogue.isError ? (
        <LoadError onRetry={() => void catalogue.refetch()} />
      ) : catalogue.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4">
            <div>
              <p className="font-medium">
                {catalogue.data.hasChanges ? "You have changes that are not on the website yet." : "Everything here is live on the website."}
              </p>
              <p className="text-sm text-muted-foreground">
                {catalogue.data.publishedAt
                  ? `Last published ${new Date(catalogue.data.publishedAt).toLocaleString("en-KE")}`
                  : "Not published yet. Until you publish, the website shows its general list."}
              </p>
            </div>
            <Button className="h-11" disabled={!catalogue.data.hasChanges || publishing} onClick={() => void publish()}>
              {publishing ? "Publishing…" : "Save and publish"}
            </Button>
          </div>

          <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
            <div>
              <p className="font-medium">Show prices and ordering on the website</p>
              <p className="text-sm text-muted-foreground">
                When off, customers see the general product list instead. Goes live when you publish.
              </p>
            </div>
            <Switch
              checked={catalogue.data.visible}
              aria-label="Show prices and ordering on the website"
              onCheckedChange={(value) => void toggleVisible(value)}
            />
          </div>

          {groups.length === 0 ? (
            <div className="rounded-xl border bg-card p-6 text-center">
              <p className="font-medium">No products yet.</p>
              <p className="mt-1 text-muted-foreground">
                Press “Add product”. For each one, enter its type (for example Salt), the brand or name,
                the pack size and the price.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <section key={group.type}>
                  <h2 className="mb-2 font-display text-lg font-semibold">{group.type}</h2>
                  <ul className="divide-y rounded-xl border bg-card">
                    {group.items.map((item) => (
                      <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                        <div className="min-w-0 flex-1 basis-48">
                          <p className="font-medium">
                            {item.name}
                            {item.unit ? <span className="text-muted-foreground"> · {item.unit}</span> : null}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {item.price === null ? "No price set" : formatKsh(item.price)}
                            {item.status === "draft" ? " · not live yet" : ""}
                          </p>
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                          <Switch
                            checked={item.available}
                            disabled={busyId === item.id}
                            aria-label={`${item.name} ${item.unit} is available`}
                            onCheckedChange={(value) => void toggleAvailable(item, value)}
                          />
                          {item.available ? "Available" : "Not available"}
                        </label>
                        <Button variant="outline" className="h-11" onClick={() => setEditing(item)}>
                          <Pencil className="mr-1 size-4" /> Edit
                        </Button>
                        <Confirm
                          trigger={
                            <Button variant="outline" className="h-11" aria-label={`Remove ${item.name} ${item.unit}`}>
                              <Trash2 className="size-4" />
                            </Button>
                          }
                          title="Remove this product?"
                          description={`${item.name}${item.unit ? ` (${item.unit})` : ""} will be removed from your list. It leaves the website when you publish.`}
                          confirmLabel="Remove"
                          onConfirm={() => void remove(item)}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {editing ? (
        <ItemDialog
          item={editing === "new" ? null : editing}
          types={types}
          onClose={() => setEditing(null)}
          onSaved={() => void refresh()}
        />
      ) : null}
    </>
  );
}

function ItemDialog({
  item,
  types,
  onClose,
  onSaved,
}: {
  item: CatalogueItem | null;
  types: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [type, setType] = useState(item?.category ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [price, setPrice] = useState(item?.price === null || !item ? "" : String(item.price));
  const [available, setAvailable] = useState(item?.available ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!type.trim()) return setError("Enter the type, for example Salt or Sugar.");
    if (!name.trim()) return setError("Enter the product or brand name.");
    const parsed = price.trim() === "" ? null : parseMoney(price);
    if (price.trim() !== "" && parsed === null) {
      return setError("Enter the price as a number, for example 1250. Leave it empty if there is no price yet.");
    }
    setError(null);
    setSaving(true);
    const input = {
      category: type.trim(),
      name: name.trim(),
      unit: unit.trim(),
      price: parsed,
      available,
      sortOrder: item?.sortOrder ?? 0,
      description: item?.description ?? "",
      choices: item?.choices ?? "",
    };
    const problem = item ? await updateItem(item.id, input) : await addItem(SECTION, input);
    setSaving(false);
    if (problem) return setError(problem);
    toast.success(item ? "Product saved." : "Product added.");
    onSaved();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item ? "Edit product" : "Add product"}</DialogTitle>
          <DialogDescription>
            The type groups similar products. If a product is not available, customers are offered other
            available products of the same type.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="item-type">Type (what it is)</Label>
            <Input
              id="item-type"
              className="h-12"
              list="wholesale-types"
              placeholder="For example Salt"
              maxLength={80}
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
            <datalist id="wholesale-types">
              {types.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-name">Product or brand</Label>
            <Input
              id="item-name"
              className="h-12"
              placeholder="For example Kensalt"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-unit">Pack size</Label>
            <Input
              id="item-unit"
              className="h-12"
              placeholder="For example 500 g bale or 50 kg sack"
              maxLength={80}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-price">Price in KSh for one pack</Label>
            <Input
              id="item-price"
              className="h-12"
              inputMode="decimal"
              placeholder="For example 1250"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-3">
            <Switch checked={available} onCheckedChange={setAvailable} aria-label="Available" />
            <span>Available now</span>
          </label>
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
              {saving ? "Saving…" : "Save product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
