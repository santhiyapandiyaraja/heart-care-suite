import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity, LayoutDashboard, Heart, History as HistoryIcon, User as UserIcon, LogOut,
  BarChart3, Settings as SettingsIcon, Shield, Stethoscope, Info, GitCompare, ShieldCheck,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

const clinical = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "New Prediction", url: "/prediction", icon: Heart },
  { title: "History", url: "/history", icon: HistoryIcon },
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
  { title: "Model Comparison", url: "/models", icon: GitCompare },
  { title: "Prevention", url: "/prevention", icon: ShieldCheck },
];

const account = [
  { title: "Profile", url: "/profile", icon: UserIcon },
  { title: "Settings", url: "/settings", icon: SettingsIcon },
  { title: "About the AI", url: "/about", icon: Info },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const { signOut, user, role } = useAuth();

  const roleItems: { title: string; url: string; icon: typeof Shield }[] = [];
  if (role === "doctor" || role === "admin") roleItems.push({ title: "Doctor", url: "/doctor", icon: Stethoscope });
  if (role === "admin") roleItems.push({ title: "Admin", url: "/admin", icon: Shield });

  const renderGroup = (label: string, items: { title: string; url: string; icon: typeof LayoutDashboard }[]) => (
    <SidebarGroup>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.url}>
              <SidebarMenuButton asChild isActive={pathname === item.url}>
                <Link to={item.url} className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" />
                  {!collapsed && <span>{item.title}</span>}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/dashboard" className="flex items-center gap-2 px-2 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary shadow-glow">
            <Activity className="h-5 w-5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold text-sidebar-foreground">HeartCare</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Clinical Suite</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {renderGroup("Clinical", clinical)}
        {roleItems.length > 0 && renderGroup("Workspace", roleItems)}
        {renderGroup("Account", account)}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        {!collapsed && user && (
          <div className="px-2 py-2 text-xs">
            <div className="font-medium text-sidebar-foreground truncate">{user.email}</div>
            <div className="text-muted-foreground capitalize">{role ?? "…"}</div>
          </div>
        )}
        <Button variant="ghost" size="sm" onClick={signOut} className="justify-start gap-2">
          <LogOut className="h-4 w-4" />
          {!collapsed && "Sign out"}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
