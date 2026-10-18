import { createFileRoute, Outlet, redirect, useNavigate, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
  SidebarHeader, SidebarFooter,
} from "@/components/ui/sidebar";
import { LayoutDashboard, Users, Bike, Wrench, Package, Receipt, Sparkles, LogOut, Crown, CalendarCheck, KeyRound, Bell, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import logo from "@/assets/logo.png";
import { useShopSettings } from "@/hooks/useShopSettings";
import { useMyRole } from "@/hooks/useMyRole";
import { useBookingAlerts, useNotificationPermission } from "@/hooks/useBookingAlerts";
import { Toaster } from "@/components/ui/sonner";


export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const staffItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Bike Sale", url: "/sales", icon: Receipt },
  { title: "Service", url: "/service", icon: Wrench },
  { title: "Bookings", url: "/bookings", icon: CalendarCheck },
  { title: "Spares Bill", url: "/spares", icon: Package },
  { title: "Stock", url: "/stock", icon: Bike },
  { title: "Customers", url: "/customers", icon: Users },
  { title: "AI Assistant", url: "/assistant", icon: Sparkles },
];

const customerItems = [
  { title: "Bikes & Price", url: "/bikes", icon: Bike },
  { title: "Service Booking", url: "/my-bookings", icon: CalendarCheck },
];

function Layout() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [email, setEmail] = useState<string>("");
  const { shop: SHOP } = useShopSettings();
  const { role, isLoading: roleLoading } = useMyRole();
  const isCustomer = role === "customer";
  const items = isCustomer ? customerItems : staffItems;
  const isStaff = !roleLoading && (role === "owner" || role === "staff");
  const { pendingCount } = useBookingAlerts(isStaff);
  const { permission, request: requestNotifications } = useNotificationPermission(isStaff);


  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  useEffect(() => {
    if (roleLoading || !isCustomer) return;
    const allowed = ["/bikes", "/my-bookings"];
    if (!allowed.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
      navigate({ to: "/bikes", replace: true });
    }
  }, [roleLoading, isCustomer, pathname, navigate]);


  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-muted/30">
        <Sidebar collapsible="icon">
          <SidebarHeader className="p-3">
            <div className="flex items-center gap-2">
              <img src={SHOP.logo_url || logo} alt="" className="h-8 w-auto bg-white rounded p-1" width={400} height={200} />
              <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="font-bold text-sm truncate">{SHOP.name}</p>
                <p className="text-[10px] text-sidebar-foreground/60 truncate">{isCustomer ? "Customer Portal" : "Showroom Manager"}</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>{isCustomer ? "Menu" : "Manage"}</SidebarGroupLabel>

              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const active = pathname === item.url || pathname.startsWith(item.url + "/");
                    return (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                          <Link to={item.url}>
                            <item.icon />
                            <span>{item.title}</span>
                            {item.url === "/bookings" && pendingCount > 0 && (
                              <span className="ml-auto rounded-full bg-primary px-2 text-[10px] font-bold leading-5 text-primary-foreground group-data-[collapsible=icon]:hidden">
                                {pendingCount}
                              </span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                  {role === "owner" && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild isActive={pathname.startsWith("/owner")} tooltip="Owner">
                        <Link to="/owner">
                          <Crown />
                          <span>Owner</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>

              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter className="p-2">
            <div className="text-[10px] text-sidebar-foreground/60 px-2 group-data-[collapsible=icon]:hidden truncate">
              {email}
            </div>
            <SidebarMenu>
              <SidebarMenuItem>
                <ChangePasswordDialog
                  trigger={
                    <SidebarMenuButton tooltip="Change Password">
                      <KeyRound />
                      <span>Change Password</span>
                    </SidebarMenuButton>
                  }
                />
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={signOut} tooltip="Logout">

                  <LogOut />
                  <span>Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center gap-3 border-b bg-background px-4 sticky top-0 z-10">
            <SidebarTrigger />
            <div className="flex-1" />
            {isStaff && (
              <>
                {permission !== "granted" && permission !== "unsupported" && (
                  <Button size="sm" variant="outline" onClick={() => void requestNotifications()}>
                    <Bell className="h-4 w-4" /> Enable Notifications
                  </Button>
                )}
                <Button asChild size="sm" variant={pendingCount > 0 ? "default" : "ghost"} className="relative">
                  <Link to="/bookings">
                    {pendingCount > 0 ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                    <span className="hidden sm:inline">Bookings</span>
                    {pendingCount > 0 && (
                      <span className="ml-1 rounded-full bg-background px-1.5 text-[10px] font-bold text-foreground">
                        {pendingCount}
                      </span>
                    )}
                  </Link>
                </Button>
              </>
            )}
            {!isCustomer && (
              <Button asChild size="sm" variant="outline">
                <Link to="/assistant"><Sparkles className="h-4 w-4" /> Assistant</Link>
              </Button>
            )}



          </header>
          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>
        </div>
        <Toaster richColors position="top-right" />
      </div>
    </SidebarProvider>
  );
}
