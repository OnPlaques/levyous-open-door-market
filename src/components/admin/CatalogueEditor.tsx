import { memo, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ImagePlus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { LoadError, PageHeader } from "@/components/admin/Page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
  uploadProductPhoto,
} from "@/data/catalogue";
import { parseMoney } from "@/lib/money";
import { PHOTO_ACCEPT, photoProblem } from "@/lib/product-photo";

/** Lists whose items can carry a photo on the website. */
const PHOTO_SECTIONS: Section[] = ["household", "agri", "spares"];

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
  const quickRef = useRef<HTMLInputElement>(null);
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

  // Rows only redraw when their own item changes: the handlers they call never change.
  const latest = useRef({ toggleAvailable, savePrice, remove, setEditing });
  latest.current = { toggleAvailable, savePrice, remove, setEditing };
  const actions = useRef<RowActions>({
    toggle: (item, value) => void latest.current.toggleAvailable(item, value),
    price: (item, price) => void latest.current.savePrice(item, price),
    remove: (item) => void latest.current.remove(item),
    edit: (item) => latest.current.setEditing(item),
  }).current;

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
    toast("Removed", {
      duration: 6000,
      action: {
        label: "Undo",
        onClick: () => {
          const { id: _id, status: _status, ...rest } = item;
          void addItem(section, rest).then((p) => {
            if (p) toast.error(typeof p === "string" ? p : "Could not undo.");
            void refresh();
          });
        },
      },
    });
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
      <PageHeader title={texts.title} />

      {catalogue.isError ? (
        <LoadError onRetry={() => void catalogue.refetch()} />
      ) : catalogue.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3">
            <div className="flex items-center gap-3">
              <Switch
                checked={catalogue.data.visible}
                aria-label={texts.visibleTitle}
                onCheckedChange={(value) => void toggleVisible(value)}
              />
              <span className="text-sm font-medium">
                {catalogue.data.visible ? "Showing on website" : "Hidden"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {catalogue.data.hasChanges
                  ? "Not published"
                  : catalogue.data.publishedAt
                    ? "Live"
                    : texts.notPublishedHint}
              </span>
              <Button
                className="h-11"
                disabled={!catalogue.data.hasChanges || publishing}
                onClick={() => void publish()}
              >
                {publishing ? "Publishing…" : "Publish"}
              </Button>
            </div>
          </div>

          <QuickAdd
            section={section}
            texts={texts}
            types={types}
            keepType={lastType}
            onType={setLastType}
            inputRef={quickRef}
            onSaved={(item) => {
              patch((d) => markChanged(d, [...d.items, item]));
              void refresh();
            }}
          />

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
              <p className="font-medium text-muted-foreground">
                {search ? "No match." : "Nothing here yet."}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <section key={group.type}>
                  <h2 className="mb-2 font-display text-lg font-semibold">{group.type}</h2>
                  <ul className="divide-y rounded-xl border bg-card">
                    {group.items.map((item) => (
                      <ItemRow key={item.id} item={item} actions={actions} />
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

type RowActions = {
  toggle: (item: CatalogueItem, value: boolean) => void;
  price: (item: CatalogueItem, price: number | null) => void;
  remove: (item: CatalogueItem) => void;
  edit: (item: CatalogueItem) => void;
};

const ItemRow = memo(function ItemRow({
  item,
  actions,
}: {
  item: CatalogueItem;
  actions: RowActions;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt=""
          width={44}
          height={44}
          loading="lazy"
          className="size-11 shrink-0 rounded-md border bg-white object-contain"
        />
      ) : null}
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-medium">
          {item.name}
          {item.unit ? <span className="text-muted-foreground"> · {item.unit}</span> : null}
        </p>
        {item.status === "draft" ? (
          <p className="text-xs text-muted-foreground">Not live yet</p>
        ) : null}
      </div>
      <PriceCell item={item} onSave={(price) => actions.price(item, price)} />
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={item.available}
          aria-label={`${item.name} ${item.unit} is available`}
          onCheckedChange={(value) => actions.toggle(item, value)}
        />
        <span className="hidden sm:inline">{item.available ? "In stock" : "Out"}</span>
      </label>
      <Button
        variant="outline"
        className="h-11"
        aria-label={`Edit ${item.name}`}
        onClick={() => actions.edit(item)}
      >
        <Pencil className="size-4" aria-label="Edit" />
      </Button>
      <Button
        variant="outline"
        className="h-11"
        aria-label={`Remove ${item.name} ${item.unit}`}
        onClick={() => actions.remove(item)}
      >
        <Trash2 className="size-4" />
      </Button>
    </li>
  );
});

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
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent | null, another: boolean) {
    event?.preventDefault();
    if (!type.trim()) return setError("Enter the type.");
    if (!name.trim()) return setError("Enter the name.");
    const parsed = price.trim() === "" ? null : parseMoney(price);
    if (price.trim() !== "" && parsed === null) {
      return setError("Price must be a number.");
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
      imageUrl,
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
          <DialogTitle>Edit</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void save(e, false)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="item-type">Type</Label>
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
            <Label htmlFor="item-name">Name</Label>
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
            <Label htmlFor="item-price">Price (KSh)</Label>
            <Input
              id="item-price"
              className="h-12"
              inputMode="decimal"
              placeholder="1250"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          {PHOTO_SECTIONS.includes(section) ? (
            <PhotoPicker value={imageUrl} onChange={setImageUrl} />
          ) : null}
          <label className="flex items-center gap-3">
            <Switch checked={available} onCheckedChange={setAvailable} aria-label="Available" />
            <span>In stock</span>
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

/** One row at the top of the list: type the product, press Enter, it is added. */
function QuickAdd({
  section,
  texts,
  types,
  keepType,
  onType,
  inputRef,
  onSaved,
}: {
  section: Section;
  texts: EditorTexts;
  types: string[];
  keepType: string;
  onType: (type: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSaved: (item: CatalogueItem) => void;
}) {
  const [type, setType] = useState(keepType);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const typeRef = useRef<HTMLInputElement>(null);

  async function add(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!type.trim() || !name.trim()) {
      setError(type.trim() ? "Enter the name." : "Enter the type.");
      (type.trim() ? inputRef.current : typeRef.current)?.focus();
      return;
    }
    const parsed = price.trim() === "" ? null : parseMoney(price);
    if (price.trim() !== "" && parsed === null) return setError("Price must be a number.");
    setError(null);
    setSaving(true);
    const input = {
      category: type.trim(),
      name: name.trim(),
      unit: unit.trim(),
      price: parsed,
      available: true,
      sortOrder: 0,
      description: "",
      choices: "",
      imageUrl,
    };
    const problem = await addItem(section, input);
    setSaving(false);
    if (problem) return setError(problem);
    toast.success("Added", { duration: 1200 });
    onType(type.trim());
    onSaved({ id: `new-${Date.now()}`, status: "draft", ...input });
    setName("");
    setUnit("");
    setPrice("");
    setImageUrl("");
    inputRef.current?.focus();
  }

  return (
    <form
      onSubmit={(e) => void add(e)}
      noValidate
      className="mb-6 grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-[1fr_1.4fr_1fr_7rem_auto]"
    >
      <Input
        ref={typeRef}
        className="h-11"
        list={`${section}-quick-types`}
        placeholder={`Type, ${texts.typeExample.replace("For example ", "").toLowerCase()}`}
        aria-label="Type"
        maxLength={80}
        value={type}
        onChange={(e) => setType(e.target.value)}
      />
      <datalist id={`${section}-quick-types`}>
        {types.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <Input
        ref={inputRef}
        className="h-11"
        placeholder="Name"
        aria-label="Name"
        maxLength={120}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        className="h-11"
        placeholder={texts.packLabel}
        aria-label={texts.packLabel}
        maxLength={80}
        value={unit}
        onChange={(e) => setUnit(e.target.value)}
      />
      <Input
        className="h-11"
        inputMode="decimal"
        placeholder="Price"
        aria-label="Price"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      <Button type="submit" className="h-11" disabled={saving}>
        <Plus className="mr-1 size-4" /> Add
      </Button>
      {PHOTO_SECTIONS.includes(section) ? (
        <div className="sm:col-span-5">
          <PhotoPicker value={imageUrl} onChange={setImageUrl} compact />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive sm:col-span-5">
          {error}
        </p>
      ) : null}
    </form>
  );
}

/** Optional photo. It is resized to a uniform square on this device before it is saved. */
function PhotoPicker({
  value,
  onChange,
  compact = false,
}: {
  value: string;
  onChange: (url: string) => void;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) return void toast.error(problem);
    setBusy(true);
    const result = await uploadProductPhoto(file);
    setBusy(false);
    if (input.current) input.current.value = "";
    if (camera.current) camera.current.value = "";
    if (result.url === null) return void toast.error(result.error);
    onChange(result.url);
    toast.success("Photo added. Press Publish to show it on the website.");
  }

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <img
          src={value}
          alt="Product"
          width={56}
          height={56}
          className="size-14 rounded-md border bg-white object-contain"
        />
      ) : null}
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        className="sr-only"
        aria-label="Choose a product photo"
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Take a product photo"
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      <Button
        type="button"
        variant="outline"
        className={compact ? "h-9" : "h-11"}
        disabled={busy}
        onClick={() => camera.current?.click()}
      >
        <Camera className="mr-1 size-4" />
        {busy ? "Uploading…" : "Take photo"}
      </Button>
      <Button
        type="button"
        variant="outline"
        className={compact ? "h-9" : "h-11"}
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <ImagePlus className="mr-1 size-4" />
        {value ? "Change" : "Choose"}
      </Button>
      {value && !busy ? (
        <Button
          type="button"
          variant="ghost"
          className={compact ? "h-9" : "h-11"}
          aria-label="Remove photo"
          onClick={() => onChange("")}
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}
