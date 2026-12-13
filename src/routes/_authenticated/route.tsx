import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

// Everything under this folder needs a signed-in person. It runs in the browser
// only, because the session is kept in the browser.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // Loaded on demand so the public website never downloads the sign-in code.
    const { hasSession } = await import("@/data/session");
    if (!(await hasSession())) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
