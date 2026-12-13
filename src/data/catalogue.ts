// The website catalogue as the owner edits it (drafts), and "Save and publish".
import { queryOptions } from "@tanstack/react-query";

import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase as typedClient } from "@/integrations/supabase/client";
import { prepareProductPhoto } from "@/lib/product-photo";

// The generated types do not know the photo column yet.
const supabase = typedClient as unknown as SupabaseClient;

export type Section = "wholesale" | "school" | "household" | "agri" | "spares";

export type CatalogueItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  price: number | null;
  available: boolean;
  sortOrder: number;
  description: string;
  choices: string;
  /** Optional square product photo (public link); empty means none. */
  imageUrl: string;
  /** "draft" means this item has changes that are not on the website yet. */
  status: "draft" | "published";
};

export type CatalogueItemInput = Omit<CatalogueItem, "id" | "status">;

export type Catalogue = {
  items: CatalogueItem[];
  /** The owner's show/hide choice; goes live with the next publish. */
  visible: boolean;
  publishedVisible: boolean;
  hasChanges: boolean;
  publishedAt: string | null;
};

export async function fetchCatalogue(section: Section): Promise<Catalogue> {
  const [itemsRes, sectionRes] = await Promise.all([
    supabase
      .from("catalogue_items")
      .select(
        "id, name, category, unit, price, available, sort_order, description, choices, image_url, status",
      )
      .eq("section", section)
      .order("sort_order")
      .order("created_at")
      .limit(1000),
    supabase
      .from("catalogue_sections")
      .select("visible, dirty, published_visible, published_at")
      .eq("section", section)
      .maybeSingle(),
  ]);
  if (itemsRes.error) throw new Error(itemsRes.error.message);
  if (sectionRes.error || !sectionRes.data) {
    throw new Error(sectionRes.error?.message ?? "Section not found");
  }
  const s = sectionRes.data;
  return {
    items: (itemsRes.data ?? []).map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category,
      unit: i.unit,
      price: i.price === null ? null : Number(i.price),
      available: i.available,
      sortOrder: i.sort_order,
      description: i.description,
      choices: i.choices,
      imageUrl: typeof i.image_url === "string" ? i.image_url : "",
      status: i.status === "published" ? "published" : "draft",
    })),
    visible: s.visible,
    publishedVisible: s.published_visible,
    hasChanges: s.dirty || s.visible !== s.published_visible || s.published_at === null,
    publishedAt: s.published_at,
  };
}

export const catalogueQueryOptions = (section: Section) =>
  queryOptions({ queryKey: ["catalogue", section], queryFn: () => fetchCatalogue(section) });

const SAVE_PROBLEM = "We could not save the item. Please try again.";

function toRow(input: CatalogueItemInput) {
  return {
    name: input.name,
    category: input.category,
    unit: input.unit,
    price: input.price,
    available: input.available,
    sort_order: input.sortOrder,
    description: input.description,
    choices: input.choices,
    image_url: input.imageUrl,
  };
}

/** Each of these returns a plain-English problem, or null when it worked. */
export async function addItem(section: Section, input: CatalogueItemInput): Promise<string | null> {
  const { error } = await supabase.from("catalogue_items").insert({ section, ...toRow(input) });
  return error ? SAVE_PROBLEM : null;
}

export async function updateItem(id: string, input: CatalogueItemInput): Promise<string | null> {
  const { error } = await supabase.from("catalogue_items").update(toRow(input)).eq("id", id);
  return error ? SAVE_PROBLEM : null;
}

export async function setItemAvailable(id: string, available: boolean): Promise<string | null> {
  const { error } = await supabase.from("catalogue_items").update({ available }).eq("id", id);
  return error ? SAVE_PROBLEM : null;
}

export async function deleteItem(id: string): Promise<string | null> {
  const { error } = await supabase.from("catalogue_items").delete().eq("id", id);
  return error ? "We could not remove the item. Please try again." : null;
}

export async function setSectionVisible(
  section: Section,
  visible: boolean,
): Promise<string | null> {
  const { error } = await supabase
    .from("catalogue_sections")
    .update({ visible })
    .eq("section", section);
  return error ? "We could not save that. Please try again." : null;
}

/** Makes the draft live on the website and logs who published what. */
export async function publishCatalogue(section: Section): Promise<string | null> {
  const { error } = await supabase.rpc("publish_catalogue", { _section: section });
  return error ? "We could not publish. Check your connection and try again." : null;
}

export type PublishEntry = {
  id: string;
  at: string;
  by: string;
  items: number;
  added: string[];
  removed: string[];
  changed: string[];
};

const names = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

export async function fetchPublishHistory(section: Section): Promise<PublishEntry[]> {
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, actor_id, details, created_at")
    .eq("action", "catalogue.published")
    .eq("details->>section", section)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter((id): id is string => !!id))];
  const people = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", actorIds);
    for (const p of profiles ?? []) people.set(p.id, p.full_name);
  }
  return rows.map((r) => {
    const details = (r.details ?? {}) as Record<string, unknown>;
    return {
      id: r.id,
      at: r.created_at,
      by: (r.actor_id && people.get(r.actor_id)) || "Owner",
      items: typeof details["items"] === "number" ? details["items"] : 0,
      added: names(details["added"]),
      removed: names(details["removed"]),
      changed: names(details["changed"]),
    };
  });
}

export const publishHistoryQueryOptions = (section: Section) =>
  queryOptions({
    queryKey: ["catalogue", section, "history"],
    queryFn: () => fetchPublishHistory(section),
  });

/** Resizes the photo to a uniform square and stores it. Returns its public link, or a problem. */
export async function uploadProductPhoto(
  file: File,
): Promise<{ url: string; error: null } | { url: null; error: string }> {
  const body = await prepareProductPhoto(file);
  if (!body) return { url: null, error: "We could not read that photo. Try another one." };
  const path = `${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage
    .from("product-photos")
    .upload(path, body, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) return { url: null, error: "We could not upload the photo. Please try again." };
  const { data } = supabase.storage.from("product-photos").getPublicUrl(path);
  return { url: data.publicUrl, error: null };
}
