import {
  createFileRoute,
  Outlet,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { AppSidebar } from "@/components/admin/AppSidebar";
import { LoadError } from "@/components/admin/Page";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { catalogueQueryOptions } from "@/data/catalogue";
import { activityQueryOptions } from "@/data/activity";
import { approvalsQueryOptions } from "@/data/workflow";
import { shopsQueryOptions } from "@/data/shops";
import { pendingStaffQueryOptions, workersQueryOptions } from "@/data/workers";
import { currentRecordQueryOptions } from "@/data/records";
import { statementsQueryOptions } from "@/data/statements";
import { meQueryOptions, signOut } from "@/data/session";
import { firstNameOf } from "@/lib/greeting";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({
    meta: [
      { title: "Shop manager | Levyous Food Store" },
      { name: "description", content: "Manage the Levyous Food Store shops, workers and records." },
      { property: "og:title", content: "Shop manager | Levyous Food Store" },
      {
        property: "og:description",
        content: "Manage the Levyous Food Store shops, workers and records.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppLayout,
});

function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    navigate({ to: "/auth", replace: true });
  };
}

function CenteredCard({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </main>
  );
}

function AppLayout() {
  // Key the fade-in on the page that is actually on screen. The address changes the moment a
  // tab is tapped, while the old page is still showing, which replayed the old page first.
  const pageKey = useRouterState({
    select: (s) => s.matches[s.matches.length - 1]?.pathname ?? "",
  });
  const { data: me, isPending, isError, refetch } = useQuery(meQueryOptions);
  const handleSignOut = useSignOut();
  const queryClient = useQueryClient();
  const isOwner = me?.role === "admin" && !me.mustChangePassword;
  const isWorker = me?.role === "worker" && !me.pending && !me.mustChangePassword;
  const myShopId = me?.shopId ?? null;

  // Once the owner is in, quietly get the other tabs ready, one at a time so a slow connection
  // is never swamped. Screens open at once because their pieces are already here.
  const router = useRouter();
  useEffect(() => {
    // Workers: get the other screens' code ready so tabs open at once.
    if (isWorker) {
      const timer = window.setTimeout(() => {
        for (const to of [
          "/app/record",
          "/app/stock",
          "/app/funds",
          "/app/records",
          "/app/vault",
        ] as const) {
          void router.preloadRoute({ to }).catch(() => undefined);
        }
        if (myShopId) void queryClient.prefetchQuery(currentRecordQueryOptions(myShopId));
      }, 800);
      return () => window.clearTimeout(timer);
    }
    if (!isOwner) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    let stopped = false;
    const steps: (() => Promise<unknown>)[] = [
      () => queryClient.prefetchQuery(catalogueQueryOptions("household")),
      () => router.preloadRoute({ to: "/app/products" }),
      () => queryClient.prefetchQuery(approvalsQueryOptions),
      () => queryClient.prefetchQuery(shopsQueryOptions),
      () => router.preloadRoute({ to: "/app/records" }),
      () => queryClient.prefetchQuery(workersQueryOptions),
      () => queryClient.prefetchQuery(pendingStaffQueryOptions),
      () => router.preloadRoute({ to: "/app/vault" }),
      () => queryClient.prefetchQuery(statementsQueryOptions),
      () => router.preloadRoute({ to: "/app/eagle-eye" }),
      () => queryClient.prefetchQuery(activityQueryOptions),
      ...(["wholesale", "school", "agri", "spares"] as const).map(
        (section) => () => queryClient.prefetchQuery(catalogueQueryOptions(section)),
      ),
    ];
    async function run() {
      for (const step of steps) {
        if (stopped) return;
        await step().catch(() => undefined);
        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
    }
    const timer = window.setTimeout(() => {
      if (!connection?.saveData) void run();
    }, 1200);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [isOwner, isWorker, myShopId, queryClient, router]);

  if (isPending) {
    // Same outline as the real screen, so nothing jumps when the data arrives.
    return (
      <div className="flex min-h-svh w-full bg-background">
        <div className="hidden w-64 border-r bg-sidebar md:block" />
        <div className="flex-1">
          <div className="h-14 border-b" />
          <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-8 sm:py-8">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-20 w-full max-w-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <CenteredCard>
        <LoadError onRetry={() => void refetch()} />
      </CenteredCard>
    );
  }

  if (!me) {
    return (
      <CenteredCard>
        <h1 className="font-display text-2xl font-semibold">This account cannot be used</h1>
        <p className="mt-2 text-muted-foreground">Ask the owner.</p>
        <Button className="mt-6 h-12 w-full" onClick={handleSignOut}>
          Sign out
        </Button>
      </CenteredCard>
    );
  }

  if (me.pending) {
    return (
      <CenteredCard>
        <p className="font-display text-lg font-semibold text-primary">Levyous Food Store</p>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">
          Hello {firstNameOf(me.fullName)}, you are almost in
        </h1>
        <p className="mt-2 text-muted-foreground">Waiting for the owner to approve your account.</p>
        <Button className="mt-6 h-12 w-full" onClick={() => void refetch()}>
          Check again
        </Button>
        <Button variant="outline" className="mt-3 h-12 w-full" onClick={handleSignOut}>
          Sign out
        </Button>
      </CenteredCard>
    );
  }

  if (me.mustChangePassword) {
    return (
      <CenteredCard>
        <p className="font-display text-lg font-semibold text-primary">Levyous Food Store</p>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">
          Set your own password
        </h1>
        <p className="mb-6 mt-1 text-muted-foreground">Choose a new one.</p>
        <PasswordForm currentLabel="Temporary password" />
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-6 text-sm font-medium text-primary underline"
        >
          Sign out
        </button>
      </CenteredCard>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-svh w-full bg-background">
        <AppSidebar me={me} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background/90 px-3 backdrop-blur sm:px-5">
            <SidebarTrigger className="size-10" aria-label="Open or close the menu" />
            <div className="ml-auto flex min-w-0 items-center gap-3">
              <div className="min-w-0 text-right leading-tight">
                <p className="truncate text-sm font-semibold">{me.fullName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {me.role === "admin" ? "Owner" : (me.shopName ?? "Worker")}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
              >
                {me.fullName.trim().charAt(0).toUpperCase()}
              </span>
            </div>
          </header>
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-8 sm:py-10">
            <div key={pageKey} className="admin-view">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
