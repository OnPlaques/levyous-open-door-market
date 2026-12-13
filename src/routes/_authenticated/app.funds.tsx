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
      <PageHeader
        title="Funds transfer"
        description="Write down money you sent or handed to the owner. The owner confirms when it arrives."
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
        <TodayRecord shopId={me.shopId} shopName={me.shopName ?? "Your shop"} focus="funds" />
      )}
    </>
  );
}
