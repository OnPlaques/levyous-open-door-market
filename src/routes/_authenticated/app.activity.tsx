import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { LoadError, OwnerOnly, PageHeader } from "@/components/admin/Page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { activityQueryOptions, type ActivityItem } from "@/data/activity";

export const Route = createFileRoute("/_authenticated/app/activity")({
  component: () => (
    <OwnerOnly>
      <ActivityPage />
    </OwnerOnly>
  ),
});

const FILTERS: { key: "all" | ActivityItem["tone"]; label: string }[] = [
  { key: "all", label: "Everything" },
  { key: "record", label: "Daily records" },
  { key: "price", label: "Prices" },
  { key: "team", label: "Shops and workers" },
  { key: "flag", label: "Needs a look" },
];

const DOT: Record<ActivityItem["tone"], string> = {
  record: "bg-primary",
  price: "bg-[#c96b35]",
  team: "bg-[#4aa9df]",
  flag: "bg-destructive",
  other: "bg-muted-foreground",
};

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yest.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" });
}

function ActivityPage() {
  const q = useQuery(activityQueryOptions);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const items = (q.data ?? []).filter((i) => filter === "all" || i.tone === filter);

  const groups: { label: string; rows: ActivityItem[] }[] = [];
  for (const it of items) {
    const label = dayLabel(it.at);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.rows.push(it);
    else groups.push({ label, rows: [it] });
  }

  return (
    <>
      <PageHeader
        title="Activity"
        description="What your workers and you have done, newest first."
        action={
          <Button variant="outline" onClick={() => void q.refetch()} disabled={q.isFetching}>
            {q.isFetching ? "Refreshing…" : "Refresh"}
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={
              "rounded-full border px-4 py-2 text-sm font-semibold transition-colors " +
              (filter === f.key
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted")
            }
          >
            {f.label}
          </button>
        ))}
      </div>
      {q.isError ? (
        <LoadError onRetry={() => void q.refetch()} />
      ) : q.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : groups.length === 0 ? (
        <p className="rounded-xl border bg-card p-5 text-muted-foreground">
          Nothing here yet. Activity shows up as your workers close days and you publish prices.
        </p>
      ) : (
        <div className="space-y-8">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
                {g.label}
              </h2>
              <ul className="divide-y rounded-xl border bg-card">
                {g.rows.map((it) => (
                  <li key={it.id} className="flex gap-3 p-4">
                    <span className={`mt-2 size-2.5 shrink-0 rounded-full ${DOT[it.tone]}`} />
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug">
                        <strong>{it.who}</strong> {it.text}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {new Date(it.at).toLocaleTimeString("en-KE", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
