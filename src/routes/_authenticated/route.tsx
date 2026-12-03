import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { hasSession } from "@/data/session";

// Everything under this folder needs a signed-in person. It runs in the browser
// only, because the session is kept in the browser.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (!(await hasSession())) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
