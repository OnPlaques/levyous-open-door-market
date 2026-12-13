// Turns the published catalogue (a flat list the owner edits in the staff app)
// into the shapes the public website shows.
export type PublishedItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  /** null means the price is not set: the website shows "Ask for price". */
  price: number | null;
  description: string;
  choices: string;
  /** Optional square product photo link. */
  image?: string;
  /** Only the wholesale list sends this; missing means available. */
  available?: boolean;
};

export type SchoolVariant = { label: string; price: number | null };
export type SchoolChoice = { label: string; values: string[] };
export type SchoolItem = {
  id: string;
  name: string;
  note?: string;
  variantLabel?: string;
  variants: SchoolVariant[];
  choices?: SchoolChoice[];
};
export type SchoolIcon = "book" | "pencil" | "shoe" | "bed" | "soap" | "snack";
export type SchoolGroup = { name: string; icon: SchoolIcon; items: SchoolItem[] };

const OTHER = "Other items";

function iconFor(category: string): SchoolIcon {
  const c = category.toLowerCase();
  if (/book|paper/.test(c)) return "book";
  if (/shoe|sock|uniform|cloth/.test(c)) return "shoe";
  if (/board|bed|dorm/.test(c)) return "bed";
  if (/care|soap|hygiene|toilet/.test(c)) return "soap";
  if (/snack|drink|food/.test(c)) return "snack";
  return "pencil";
}

export function parseChoices(choices: string): string[] {
  return choices
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

/** Rows with the same name in a category become one item with a size/pack picker. */
export function toSchoolGroups(items: readonly PublishedItem[]): SchoolGroup[] {
  const groups = new Map<string, SchoolGroup>();
  const byKey = new Map<string, SchoolItem>();
  for (const row of items) {
    const category = row.category.trim() || OTHER;
    let group = groups.get(category);
    if (!group) {
      group = { name: category, icon: iconFor(category), items: [] };
      groups.set(category, group);
    }
    const key = `${category}|${row.name}`;
    let item = byKey.get(key);
    if (!item) {
      item = { id: key, name: row.name, variantLabel: "Size or pack", variants: [] };
      byKey.set(key, item);
      group.items.push(item);
    }
    item.variants.push({ label: row.unit, price: row.price });
    if (!item.note && row.description) item.note = row.description;
    const values = parseChoices(row.choices);
    if (!item.choices && values.length > 0) item.choices = [{ label: "Choice", values }];
  }
  return [...groups.values()];
}

export type PriceGroup = { name: string; items: PublishedItem[] };

export function toPriceGroups(items: readonly PublishedItem[]): PriceGroup[] {
  const groups = new Map<string, PriceGroup>();
  for (const row of items) {
    const category = row.category.trim() || OTHER;
    const group = groups.get(category) ?? { name: category, items: [] };
    groups.set(category, group);
    group.items.push(row);
  }
  return [...groups.values()];
}
