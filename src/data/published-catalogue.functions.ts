// What the public website reads: only the published catalogue, never drafts.
// Runs on the server with the public key, so it works for visitors who are not signed in.
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { PublishedItem } from "@/lib/catalogue";
import { fixText } from "@/lib/text";

export type PublishedSection = { visible: boolean; items: PublishedItem[] };
export type PublishedCatalogue = {
  school: PublishedSection;
  wholesale: PublishedSection;
  household: PublishedSection;
  agri: PublishedSection;
  spares: PublishedSection;
};

const EMPTY: PublishedSection = { visible: false, items: [] };

function readItems(value: unknown): PublishedItem[] {
  if (!Array.isArray(value)) return [];
  const items: PublishedItem[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const row = entry as Record<string, unknown>;
    const text = (key: string) => (typeof row[key] === "string" ? fixText(row[key] as string) : "");
    const name = text("name");
    if (!name) continue;
    const price = row["price"];
    items.push({
      id: text("id"),
      name,
      category: text("category"),
      unit: text("unit"),
      price: typeof price === "number" && price >= 0 ? price : null,
      description: text("description"),
      choices: text("choices"),
      image: /^https:\/\//.test(text("image")) ? text("image") : "",
      available: row["available"] !== false,
    });
  }
  return items;
}

export const getPublishedCatalogue = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublishedCatalogue> => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key)
      return { school: EMPTY, wholesale: EMPTY, household: EMPTY, agri: EMPTY, spares: EMPTY };
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data, error } = await client
      .from("catalogue_sections")
      .select("section, published_items, published_visible")
      .limit(10);
    if (error || !data) {
      console.error("Could not read the published catalogue", error?.message);
      return { school: EMPTY, wholesale: EMPTY, household: EMPTY, agri: EMPTY, spares: EMPTY };
    }
    const section = (name: string): PublishedSection => {
      const row = data.find((r) => r.section === name);
      return row
        ? { visible: row.published_visible, items: readItems(row.published_items) }
        : EMPTY;
    };
    return {
      school: section("school"),
      wholesale: section("wholesale"),
      household: section("household"),
      agri: section("agri"),
      spares: section("spares"),
    };
  },
);
