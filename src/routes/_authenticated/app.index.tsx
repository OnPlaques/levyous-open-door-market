import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { LoadError } from "@/components/admin/Page";
import { Welcome } from "@/components/admin/Welcome";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/data/session";
import { shopsQueryOptions } from "@/data/shops";
import { workersQueryOptions } from "@/data/workers";

export const Route = createFileRoute("/_authenticated/app/")({
  component: HomePage,
});

function HomePage() {
  const me = useMe();
  return (
    <div className="space-y-10">
      <Welcome fullName={me.fullName} />
      {me.role === "admin" ? <OwnerOverview /> : <WorkerStart shopName={me.shopName} />}
    </div>
  );
}

function OwnerOverview() {
  const shops = useQuery(shopsQueryOptions);
  const workers = useQuery(workersQueryOptions);

  return (
    <section aria-labelledby="shops-heading">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="shops-heading" className="font-display text-lg font-semibold">
          Your shops
        </h2>
        <Link to="/app/shops" className="text-sm font-medium text-primary underline">
          Manage shops
        </Link>
      </div>
      {shops.isError ? (
        <LoadError onRetry={() => void shops.refetch()} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-3">
          {shops.isPending
            ? [0, 1, 2].map((i) => (
                <li key={i}>
                  <Skeleton className="h-28 w-full rounded-2xl" />
                </li>
              ))
            : shops.data.map((shop) => {
                const count = (workers.data ?? []).filter(
                  (w) => w.shopId === shop.id && w.active,
                ).length;
                return (
                  <li key={shop.id} className="rounded-2xl border bg-card p-5 shadow-sm">
                    <p className="truncate font-display text-lg font-semibold text-primary">
                      {shop.name}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {shop.kind === "main" ? "Main shop" : "Branch shop"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {count === 1 ? "1 worker" : `${count} workers`}
                    </p>
                  </li>
                );
              })}
        </ul>
      )}
    </section>
  );
}

function WorkerStart({ shopName }: { shopName: string | null }) {
  return (
    <section className="max-w-md rounded-2xl border bg-card p-6 shadow-sm">
      <p className="text-sm text-muted-foreground">Your shop</p>
      <p className="font-medium">{shopName ?? "Not assigned yet"}</p>
      <Button asChild className="mt-4 h-12 w-full rounded-full text-base" disabled={!shopName}>
        <Link to="/app/record">Open today's record</Link>
      </Button>
      <p className="mt-2 text-sm text-muted-foreground">
        Write down what you bought and your closing Cash, Float and Till.
      </p>
    </section>
  );
}
