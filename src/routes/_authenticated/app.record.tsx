import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader } from "@/components/admin/Page";
import { TodayRecord } from "@/components/admin/TodayRecord";
import { useMe } from "@/data/session";

export const Route = createFileRoute("/_authenticated/app/record")({
  component: TodayPage,
});

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="max-w-xl rounded-xl border bg-card p-5">
      <p className="font-medium">{title}</p>
      <div className="mt-1 text-muted-foreground">{children}</div>
    </section>
  );
}

function TodayPage() {
  const me = useMe();
  return (
    <>
      <PageHeader
        title="Today's record"
        description="Write down what was bought and the real closing balances, then submit the day."
      />
      {me.role === "admin" ? (
        <Notice title="This screen is for shop workers.">
          <Link to="/app/records" className="font-medium text-primary underline">
            Open Daily Records
          </Link>{" "}
          to see every shop's days.
        </Notice>
      ) : !me.shopId ? (
        <Notice title="You are not assigned to a shop yet.">
          Ask the owner to assign you to your shop.
        </Notice>
      ) : (
        <TodayRecord shopId={me.shopId} shopName={me.shopName ?? "Your shop"} />
      )}
    </>
  );
}
