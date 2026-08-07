import { createFileRoute, Outlet, useNavigate, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Loader2, Activity } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShareButton } from "@/components/share-button";


export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

function AuthLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Activity className="h-8 w-8 text-primary heartbeat" />
          <Loader2 className="h-4 w-4 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-secondary/30">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border/60 bg-background/85 px-4 backdrop-blur-lg">
            <SidebarTrigger />
            <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
              <Link to="/" hash="features" className="text-muted-foreground hover:text-foreground">Features</Link>
              <Link to="/doctors" className="text-muted-foreground hover:text-foreground">Doctors</Link>
              <Link to="/prevention" className="text-muted-foreground hover:text-foreground">Prevention</Link>
              <Link to="/about" className="text-muted-foreground hover:text-foreground">How it works</Link>
              <Link to="/faq" className="text-muted-foreground hover:text-foreground">FAQ</Link>
            </nav>
            <div className="flex-1" />
            <ThemeToggle />
            <ShareButton />
            <div className="hidden text-xs text-muted-foreground lg:block">HeartCare Clinical Suite</div>
          </header>

          <main className="flex-1 p-4 md:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
