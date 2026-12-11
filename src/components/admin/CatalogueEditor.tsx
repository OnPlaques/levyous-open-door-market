import { useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Confirm } from "@/components/admin/Confirm";
import { LoadError, PageHeader } from "@/components/admin/Page";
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
  type Catalogue,
  type CatalogueItem,
  type Section,
} from "@/data/catalogue";
import { parseMoney } from "@/lib/money";

export type EditorTexts = {
  title: string;
  description: string;
  typeExample: string;
  nameExample: string;
  packLabel: string;
  packExample: string;
  dialogHint: string;
  visibleTitle: string;
  visibleHint: string;
  emptyHint: string;
  notPublishedHint: string;
};

const compare = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base", numeric: true });

export function CatalogueEditor({ section, texts }: { section: Section; texts: EditorTexts }) {
  const queryClient = useQueryClient();
  const catalogue = useQuery(catalogueQueryOptions(section));
  const [editing, setEditing] = useState<CatalogueItem | "new" | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [search, setSearch] = useState("");
  const [lastType, setLastType] = useState("");
  const key = ["catalogue", section] as const;

  /** Change the list on screen at once; the save runs behind it. */
  function patch(change: (data: Catalogue) => Catalogue) {
    queryClient.setQueryData<Catalogue>(key, (data) => (data ? change(data) : data));
  }
  const markChanged = (data: Catalogue, items: CatalogueItem[]): Catalogue => ({
    ...data,
    items,
    hasChanges: true,
  });

  const groups = useMemo(() => {
    const map = new Map<string, CatalogueItem[]>();
    const needle = search.trim().toLowerCase();
    for (const item of catalogue.data?.items ?? []) {
      if (needle && !`${item.name} ${item.unit} ${item.category}`.toLowerCase().includes(needle)) {
        continue;
      }
      const type = item.category.trim() || "Other";
      map.set(type, [...(map.get(type) ?? []), item]);
    }
    return [...map.entries()]
      .sort(([a], [b]) => compare(a, b))
      .map(([type, items]) => ({
        type,
        items: [...items].sort((a, b) => compare(a.name, b.name) || compare(a.unit, b.unit)),
      }));
  }, [catalogue.data, search]);

  const types = useMemo(
    () =>
      [...new Set((catalogue.data?.items ?? []).map((i) => i.category.trim() || "Other"))].sort(
        compare,
      ),
    [catalogue.data],
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["catalogue", section] });

  async function toggleAvailable(item: CatalogueItem, available: boolean) {
    patch((d) =>
      markChanged(
        d,
        d.items.map((i) => (i.id === item.id ? { ...i, available, status: "draft" } : i)),
      ),
    );
    const problem = await setItemAvailable(item.id, available);
    if (problem) {
      toast.error(problem);
      await refresh();
    }
  }

  async function savePrice(item: CatalogueItem, price: number | null) {
    patch((d) =>
      markChanged(
        d,
        d.items.map((i) => (i.id === item.id ? { ...i, price, status: "draft" } : i)),
      ),
    );
    const { id: _id, status: _status, ...rest } = item;
    const problem = await updateItem(item.id, { ...rest, price });
    if (problem) {
      toast.error(problem);
      await refresh();
    } else {
      toast.success(`${item.name} price saved.`, { duration: 1500 });
    }
  }

  async function remove(item: CatalogueItem) {
    patch((d) =>
      markChanged(
        d,
        d.items.filter((i) => i.id !== item.id),
      ),
    );
    const problem = await deleteItem(item.id);
    if (problem) {
      toast.error(problem);
      return void refresh();
    }
    toast.success("Product removed.");
  }

  async function toggleVisible(visible: boolean) {
    patch((d) => ({ ...d, visible, hasChanges: true }));
    const problem = await setSectionVisible(section, visible);
    if (problem) return toast.error(problem);
    await refresh();
  }

  async function publish() {
    setPublishing(true);
    const problem = await publishCatalogue(section);
    setPublishing(false);
    if (problem) return toast.error(problem);
    toast.success("Published. The website now shows these products.");
    await refresh();
    await queryClient.invalidateQueries({ queryKey: ["published-catalogue"] });
  }

  return (
    <>
      <PageHeader
        title={texts.title}
        description={texts.description}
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
                {catalogue.data.hasChanges
                  ? "You have changes that are not on the website yet."
                  : "Everything here is live on the website."}
              </p>
              <p className="text-sm text-muted-foreground">
                {catalogue.data.publishedAt
                  ? `Last published ${new Date(catalogue.data.publishedAt).toLocaleString("en-KE")}`
                  : texts.notPublishedHint}
              </p>
            </div>
            <Button
              className="h-11"
              disabled={!catalogue.data.hasChanges || publishing}
              onClick={() => void publish()}
            >
              {publishing ? "Publishing…" : "Save and publish"}
            </Button>
          </div>

          <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
            <div>
              <p className="font-medium">{texts.visibleTitle}</p>
              <p className="text-sm text-muted-foreground">{texts.visibleHint}</p>
            </div>
            <Switch
              checked={catalogue.data.visible}
              aria-label={texts.visibleTitle}
              onCheckedChange={(value) => void toggleVisible(value)}
            />
          </div>

          {(catalogue.data.items.length ?? 0) > 6 ? (
            <div className="relative mb-4">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-3.5 size-4 text-muted-foreground"
              />
              <Input
                className="h-11 pl-9"
                type="search"
                placeholder="Search products"
                aria-label="Search products"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          ) : null}

          {groups.length === 0 ? (
            <div className="rounded-xl border bg-card p-6 text-center">
              <p className="font-medium">
                {search ? "No product matches your search." : "No products yet."}
              </p>
              {search ? null : <p className="mt-1 text-muted-foreground">{texts.emptyHint}</p>}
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
                            {item.unit ? (
                              <span className="text-muted-foreground"> · {item.unit}</span>
                            ) : null}
                          </p>
                          {item.status === "draft" ? (
                            <p className="text-xs text-muted-foreground">Not live yet</p>
                          ) : null}
                        </div>
                        <PriceCell item={item} onSave={(price) => void savePrice(item, price)} />
                        <label className="flex items-center gap-2 text-sm">
                          <Switch
                            checked={item.available}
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
                            <Button
                              variant="outline"
                              className="h-11"
                              aria-label={`Remove ${item.name} ${item.unit}`}
                            >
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
          section={section}
          texts={texts}
          onClose={() => setEditing(null)}
          onSaved={() => void refresh()}
          keepType={lastType}
          onType={setLastType}
        />
      ) : null}
    </>
  );
}

function ItemDialog({
  item,
  types,
  section,
  texts,
  onClose,
  onSaved,
  keepType,
  onType,
}: {
  keepType: string;
  onType: (type: string) => void;
  item: CatalogueItem | null;
  types: string[];
  section: Section;
  texts: EditorTexts;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [type, setType] = useState(item?.category ?? keepType);
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(item?.name ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [price, setPrice] = useState(item?.price === null || !item ? "" : String(item.price));
  const [available, setAvailable] = useState(item?.available ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent | null, another: boolean) {
    event?.preventDefault();
    if (!type.trim())
      return setError(
        `Enter the type, for example ${texts.typeExample.replace("For example ", "")}.`,
      );
    if (!name.trim()) return setError("Enter the product or brand name.");
    const parsed = price.trim() === "" ? null : parseMoney(price);
    if (price.trim() !== "" && parsed === null) {
      return setError(
        "Enter the price as a number, for example 1250. Leave it empty if there is no price yet.",
      );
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
    const problem = item ? await updateItem(item.id, input) : await addItem(section, input);
    setSaving(false);
    if (problem) return setError(problem);
    toast.success(item ? "Product saved." : "Product added.", { duration: 1500 });
    onSaved();
    onType(type.trim());
    if (another) {
      setName("");
      setUnit("");
      setPrice("");
      nameRef.current?.focus();
      return;
    }
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item ? "Edit product" : "Add product"}</DialogTitle>
          <DialogDescription>{texts.dialogHint}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void save(e, false)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="item-type">Type (what it is)</Label>
            <Input
              id="item-type"
              className="h-12"
              list={`${section}-types`}
              placeholder={texts.typeExample}
              maxLength={80}
              value={type}
              onChange={(e) => setType(e.target.value)}
            />
            <datalist id={`${section}-types`}>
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
              placeholder={texts.nameExample}
              maxLength={120}
              ref={nameRef}
              autoFocus={Boolean(keepType) || Boolean(item)}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-unit">{texts.packLabel}</Label>
            <Input
              id="item-unit"
              className="h-12"
              placeholder={texts.packExample}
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
            {item ? null : (
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={saving}
                onClick={() => void save(null, true)}
              >
                Save and add another
              </Button>
            )}
            <Button type="submit" className="h-11" disabled={saving}>
              {saving ? "Saving…" : "Save product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** The price sits right in the row: type it, press Enter or tap away, and it is saved. */
function PriceCell({
  item,
  onSave,
}: {
  item: CatalogueItem;
  onSave: (price: number | null) => void;
}) {
  const shown = item.price === null ? "" : String(item.price);
  const [value, setValue] = useState(shown);
  const [seen, setSeen] = useState(shown);
  const [bad, setBad] = useState(false);
  if (seen !== shown) {
    setSeen(shown);
    setValue(shown);
  }

  function commit() {
    const text = value.trim();
    if (text === shown) return setBad(false);
    const parsed = text === "" ? null : parseMoney(text);
    if (text !== "" && parsed === null) return setBad(true);
    setBad(false);
    onSave(parsed);
  }

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">KSh</span>
      <Input
        className={`h-11 w-28 text-right ${bad ? "border-destructive" : ""}`}
        inputMode="decimal"
        placeholder="No price"
        aria-label={`Price of ${item.name} ${item.unit}`}
        aria-invalid={bad}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}
