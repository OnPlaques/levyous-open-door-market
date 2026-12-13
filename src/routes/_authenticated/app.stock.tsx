import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/admin/Page";
import { TodayRecord } from "@/components/admin/TodayRecord";
import { useMe } from "@/data/session";

export const Route = createFileRoute("/_authenticated/app/stock")({
  component: Page,
});

function Page() {
  const me = useMe();
  return (
    <>
      <PageHeader
        title="Stock added"
        description="Write down stock you bought: how much, where the money came from, and a receipt photo if you have one."
      />
      {me.role === "admin" ? (
        <p className="max-w-xl rounded-xl border bg-card p-5 text-muted-foreground">
          This screen is for shop workers. See what your workers sent in{" "}
          <Link to="/app/approvals" className="font-medium text-primary underline">
            Approvals
          </Link>
          .
        </p>
      ) : !me.shopId ? (
        <p className="max-w-xl rounded-xl border bg-card p-5 text-muted-foreground">
          You are not assigned to a shop yet. Ask the owner to assign you to your shop.
        </p>
      ) : (
        <TodayRecord shopId={me.shopId} shopName={me.shopName ?? "Your shop"} focus="stock" />
      )}
    </>
  );
}
