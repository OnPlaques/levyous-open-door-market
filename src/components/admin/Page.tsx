import type { ReactNode } from "react";

import { useMe } from "@/data/session";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-primary">
          {title}
        </h1>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Hides owner-only screens from workers. The database enforces the same rule. */
export function OwnerOnly({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.role !== "admin") {
    return <p className="text-muted-foreground">This page is for the owner only.</p>;
  }
  return <>{children}</>;
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border bg-card p-5">
      <p className="font-medium">We could not load this. Check your connection.</p>
      <button type="button" onClick={onRetry} className="mt-2 font-medium text-primary underline">
        Try again
      </button>
    </div>
  );
}
