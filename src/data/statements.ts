import type { SupabaseClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { statementPath, statementProblem, type StatementKind } from "@/lib/statements";
import { localAuth } from "./session";

export type Statement = {
  id: string;
  shopId: string;
  month: string;
  kind: StatementKind;
  filePath: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
};

// The generated types do not know this table yet.
const db = () => supabase as unknown as SupabaseClient;

type Row = {
  id: string;
  shop_id: string;
  month: string;
  kind: string;
  file_path: string;
  file_name: string;
  size_bytes: number;
  created_at: string;
};

export async function fetchStatements(): Promise<Statement[]> {
  const { data, error } = await db()
    .from("shop_statements")
    .select("id, shop_id, month, kind, file_path, file_name, size_bytes, created_at")
    .order("month", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map((r) => ({
    id: r.id,
    shopId: r.shop_id,
    month: r.month,
    kind: r.kind === "till" ? "till" : "mpesa",
    filePath: r.file_path,
    fileName: r.file_name,
    sizeBytes: r.size_bytes,
    createdAt: r.created_at,
  }));
}

export const statementsQueryOptions = queryOptions({
  queryKey: ["statements"],
  queryFn: fetchStatements,
  staleTime: 60_000,
});

/** Uploads a PDF and records it. Returns a plain-English problem, or null on success. */
export async function uploadStatement(input: {
  shopId: string;
  month: string;
  kind: StatementKind;
  file: File;
}): Promise<string | null> {
  const { file } = input;
  const header = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const problem = statementProblem(file, header);
  if (problem) return problem;

  const userId = (await localAuth()).user?.id;
  if (!userId) return "Please sign in again.";

  const path = statementPath(
    input.shopId,
    input.month,
    input.kind,
    crypto.randomUUID().slice(0, 8),
  );
  const up = await supabase.storage
    .from("business-files")
    .upload(path, file, { contentType: "application/pdf", upsert: false });
  if (up.error) return "We could not upload the file. Check your connection and try again.";

  const saved = await db()
    .from("shop_statements")
    .insert({
      shop_id: input.shopId,
      month: input.month,
      kind: input.kind,
      file_path: path,
      file_name: file.name.slice(0, 200),
      size_bytes: file.size,
      uploaded_by: userId,
    });
  if (saved.error) {
    await supabase.storage.from("business-files").remove([path]);
    return "We could not save the file. Please try again.";
  }
  return null;
}

/** A link that opens the PDF for a few minutes. */
export async function statementLink(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("business-files").createSignedUrl(path, 300);
  return error ? null : data.signedUrl;
}

/** Owner only: removes the file and its record. */
export async function removeStatement(s: Statement): Promise<string | null> {
  const row = await db().from("shop_statements").delete().eq("id", s.id);
  if (row.error) return "We could not remove it. Please try again.";
  await supabase.storage.from("business-files").remove([s.filePath]);
  return null;
}
