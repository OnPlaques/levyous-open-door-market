import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeftRight,
  Archive,
  BadgeCheck,
  FileText,
  PackagePlus,
  ClipboardList,
  Eye,
  History,
  Home,
  LogOut,
  Package,
  Settings,
  Store,
  Users,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { eagleEyeQueryOptions } from "@/data/eagle-eye";
import { pendingStaffQueryOptions } from "@/data/workers";
import { signOut, type Me } from "@/data/session";
import { openFlagCount } from "@/lib/eagle-eye";

const ADMIN_TABS = [
  { title: "Home", to: "/app", icon: Home },
  { title: "Shops", to: "/app/shops", icon: Store },
  { title: "Workers", to: "/app/workers", icon: Users },
  { title: "Products and prices", to: "/app/products", icon: Package },
  { title: "Daily Records", to: "/app/records", icon: ClipboardList },
  { title: "Eagle's Eye", to: "/app/eagle-eye", icon: Eye },
  { title: "Approvals", to: "/app/approvals", icon: BadgeCheck },
  { title: "Business Vault", to: "/app/vault", icon: Archive },
  { title: "Activity", to: "/app/activity", icon: Activity },
  { title: "Settings", to: "/app/settings", icon: Settings },
] as const;

const WORKER_TABS = [
  { title: "Home", to: "/app", icon: Home },
  { title: "Today's Record", to: "/app/record", icon: ClipboardList },
  { title: "Stock added", to: "/app/stock", icon: PackagePlus },
  { title: "Funds transfer", to: "/app/funds", icon: ArrowLeftRight },
  { title: "Past Records", to: "/app/records", icon: History },
  { title: "Monthly statement", to: "/app/vault", icon: FileText },
] as const;

export function AppSidebar({ me }: { me: Me }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { setOpenMobile } = useSidebar();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const tabs = me.role === "admin" ? ADMIN_TABS : WORKER_TABS;
  // How many flags Eagle's Eye has for the owner to check (only the owner's app asks).
  // It waits a moment so the screen the owner opened loads first, even on a slow connection.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  const eagle = useQuery({ ...eagleEyeQueryOptions, enabled: me.role === "admin" && ready });
  const waiting = useQuery({ ...pendingStaffQueryOptions, enabled: me.role === "admin" && ready });
  const waitingCount = waiting.data?.length ?? 0;
  const flagCount = eagle.data ? openFlagCount(eagle.data.flags) : 0;

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="px-4 py-5">
        <div className="flex items-center gap-3">
          <img src="/levyous-mark.png" alt="" className="size-11 rounded-xl bg-white/95 p-1" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold leading-tight">Levyous</p>
            <p className="truncate text-xs uppercase tracking-wider text-sidebar-foreground/70">
              {me.role === "admin" ? "Owner" : (me.shopName ?? "Worker")}
            </p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {tabs.map((tab) => (
                <SidebarMenuItem key={tab.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.replace(/\/$/, "") === tab.to}
                    className="h-11 rounded-xl text-base data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                  >
                    <Link to={tab.to} onClick={() => setOpenMobile(false)}>
                      <tab.icon className="size-5" />
                      <span>{tab.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {tab.to === "/app/workers" && waitingCount > 0 ? (
                    <SidebarMenuBadge className="rounded-full bg-secondary text-white">
                      {waitingCount}
                    </SidebarMenuBadge>
                  ) : null}
                  {tab.to === "/app/eagle-eye" && flagCount > 0 ? (
                    <SidebarMenuBadge className="rounded-full bg-destructive text-white">
                      {flagCount > 99 ? "99+" : flagCount}
                    </SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-11 text-base" onClick={handleSignOut}>
              <LogOut className="size-5" />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
