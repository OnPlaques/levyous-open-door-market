import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/admin/Page";
import { TodayRecord } from "@/components/admin/TodayRecord";
import { useMe } from "@/data/session";

export const Route = createFileRoute("/_authenticated/app/funds")({
  component: Page,
});

function Page() {
  const me = useMe();
  return (
    <>
      <PageHeader title="Funds transfer" />
      {me.role === "admin" ? (
        <p className="max-w-xl rounded-xl border bg-card p-5 text-muted-foreground">
          For shop workers. See{" "}
          <Link to="/app/approvals" className="font-medium text-primary underline">
            Approvals
          </Link>
          .
        </p>
      ) : !me.shopId ? (
        <p className="max-w-xl rounded-xl border bg-card p-5 text-muted-foreground">
          No shop yet. Ask the owner.
        </p>
      ) : (
        <TodayRecord shopId={me.shopId} shopName={me.shopName ?? "Your shop"} focus="funds" />
      )}
    </>
  );
}
