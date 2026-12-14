import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Upload } from "lucide-react";
import { toast } from "sonner";

import { LoadError, PageHeader } from "@/components/admin/Page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { shopsQueryOptions } from "@/data/shops";
import { useMe } from "@/data/session";
import {
  removeStatement,
  statementLink,
  statementsQueryOptions,
  uploadStatement,
  type Statement,
} from "@/data/statements";
import { KIND_LABEL, monthLabel, recentMonths, type StatementKind } from "@/lib/statements";

export const Route = createFileRoute("/_authenticated/app/vault")({
  component: VaultPage,
});

function VaultPage() {
  const me = useMe();
  return me.role === "admin" ? <OwnerVault /> : <WorkerStatements />;
}

function size(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function openFile(s: Statement) {
  const url = await statementLink(s.filePath);
  if (!url) return void toast.error("We could not open that file. Try again.");
  window.open(url, "_blank", "noopener");
}

function FileRow({ s, onRemove }: { s: Statement; onRemove?: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border bg-card p-3">
      <FileText className="size-6 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{KIND_LABEL[s.kind]}</p>
        <p className="truncate text-sm text-muted-foreground">
          {s.fileName} · {size(s.sizeBytes)}
        </p>
      </div>
      <Button variant="outline" className="h-10" onClick={() => void openFile(s)}>
        Open
      </Button>
      {onRemove ? (
        <Button variant="outline" className="h-10" onClick={onRemove}>
          Remove
        </Button>
      ) : null}
    </li>
  );
}

function groupByMonth(list: Statement[]): [string, Statement[]][] {
  const map = new Map<string, Statement[]>();
  for (const s of list) map.set(s.month, [...(map.get(s.month) ?? []), s]);
  return [...map.entries()];
}

function WorkerStatements() {
  const me = useMe();
  const queryClient = useQueryClient();
  const list = useQuery(statementsQueryOptions);
  const months = recentMonths(new Date());
  const [month, setMonth] = useState(months[0] ?? "");
  const [kind, setKind] = useState<StatementKind>("mpesa");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  if (!me.shopId) {
    return (
      <>
        <PageHeader title="Monthly statement" />
        <p className="max-w-xl rounded-xl border bg-card p-5 text-muted-foreground">
          You are not assigned to a shop yet. Ask the owner.
        </p>
      </>
    );
  }
  const shopId = me.shopId;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    const problem = await uploadStatement({ shopId, month, kind, file });
    setBusy(false);
    if (input.current) input.current.value = "";
    if (problem) return void toast.error(problem);
    toast.success("Statement uploaded.");
    await queryClient.invalidateQueries({ queryKey: statementsQueryOptions.queryKey });
  }

  return (
    <div className="max-w-xl">
      <PageHeader title="Monthly statement" />
      <p className="mb-5 text-muted-foreground">
        Optional. Once a month, upload the M-Pesa or till statement for {me.shopName ?? "your shop"}{" "}
        as a PDF. It is kept safely for the owner.
      </p>

      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="space-y-1.5">
          <Label htmlFor="st-month">Month</Label>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger id="st-month" className="h-12 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m} value={m} className="h-11">
                  {monthLabel(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="st-kind">Statement</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as StatementKind)}>
            <SelectTrigger id="st-kind" className="h-12 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(KIND_LABEL) as StatementKind[]).map((k) => (
                <SelectItem key={k} value={k} className="h-11">
                  {KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label="Choose PDF statement"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <Button className="h-12 w-full" disabled={busy} onClick={() => input.current?.click()}>
          <Upload className="mr-2 size-5" aria-hidden="true" />
          {busy ? "Uploading…" : "Choose PDF and upload"}
        </Button>
      </section>

      <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Uploaded</h2>
      {list.isError ? (
        <LoadError onRetry={() => void list.refetch()} />
      ) : list.isPending ? (
        <Skeleton className="h-16 w-full rounded-xl" />
      ) : list.data.length === 0 ? (
        <p className="text-muted-foreground">Nothing uploaded yet.</p>
      ) : (
        <div className="space-y-5">
          {groupByMonth(list.data).map(([m, files]) => (
            <div key={m}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{monthLabel(m)}</h3>
              <ul className="space-y-2">
                {files.map((s) => (
                  <FileRow key={s.id} s={s} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OwnerVault() {
  const queryClient = useQueryClient();
  const shops = useQuery(shopsQueryOptions);
  const list = useQuery(statementsQueryOptions);

  async function remove(s: Statement) {
    if (!window.confirm(`Remove this ${KIND_LABEL[s.kind]} for ${monthLabel(s.month)}?`)) return;
    const problem = await removeStatement(s);
    if (problem) return void toast.error(problem);
    toast.success("Removed.");
    await queryClient.invalidateQueries({ queryKey: statementsQueryOptions.queryKey });
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="Business Vault" />
      {list.isError || shops.isError ? (
        <LoadError
          onRetry={() => {
            void list.refetch();
            void shops.refetch();
          }}
        />
      ) : list.isPending || shops.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : (
        <div className="space-y-8">
          {shops.data.map((shop) => {
            const files = list.data.filter((s) => s.shopId === shop.id);
            return (
              <section key={shop.id} aria-labelledby={`v-${shop.id}`}>
                <h2 id={`v-${shop.id}`} className="mb-3 font-display text-xl font-semibold">
                  {shop.name}
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {files.length} {files.length === 1 ? "file" : "files"}
                  </span>
                </h2>
                {files.length === 0 ? (
                  <p className="rounded-xl border bg-card p-4 text-muted-foreground">
                    No statements uploaded yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {groupByMonth(files).map(([m, group]) => (
                      <div key={m}>
                        <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                          {monthLabel(m)}
                        </h3>
                        <ul className="space-y-2">
                          {group.map((s) => (
                            <FileRow key={s.id} s={s} onRemove={() => void remove(s)} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
