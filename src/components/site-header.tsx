import { Link } from "@tanstack/react-router";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShareButton } from "@/components/share-button";

export function SiteHeader() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border/60 bg-background/85 px-4 backdrop-blur-lg md:px-8">
      <Link to="/" className="flex items-center gap-2 font-semibold">
        <Activity className="h-5 w-5 text-primary" />
        <span>HeartCare</span>
      </Link>
      <nav className="hidden flex-1 items-center gap-5 text-sm font-medium md:flex">
        <Link to="/" hash="features" className="text-muted-foreground hover:text-foreground">Features</Link>
        <Link to="/doctors" className="text-muted-foreground hover:text-foreground">Doctors</Link>
        <Link to="/prevention" className="text-muted-foreground hover:text-foreground">Prevention</Link>
        <Link to="/about" className="text-muted-foreground hover:text-foreground">How it works</Link>
        <Link to="/faq" className="text-muted-foreground hover:text-foreground">FAQ</Link>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <ShareButton />
        {user ? (
          <Button asChild size="sm"><Link to="/dashboard">Dashboard</Link></Button>
        ) : (
          <>
            <Button asChild size="sm" variant="ghost"><Link to="/auth">Sign in</Link></Button>
            <Button asChild size="sm"><Link to="/auth">Get started</Link></Button>
          </>
        )}
      </div>
    </header>
  );
}
