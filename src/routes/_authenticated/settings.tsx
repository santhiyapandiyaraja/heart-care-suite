import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Moon, Sun, Palette, Check, Bell, Shield } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useTheme, ACCENTS, type AccentKey } from "@/lib/theme-context";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — HeartCare" }] }),
  component: Settings,
});

function Settings() {
  const { mode, toggleMode, accent, setAccent } = useTheme();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-primary">Preferences</div>
        <h1 className="mt-1 text-3xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Personalize the look, feel, and notifications of your clinical workspace.</p>
      </div>

      <Card className="p-6 shadow-card">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              {mode === "dark" ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-primary" />}
              Appearance
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Switch between light and dark clinical themes.</p>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="dark" className="text-sm">Dark mode</Label>
            <Switch id="dark" checked={mode === "dark"} onCheckedChange={toggleMode} />
          </div>
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Palette className="h-5 w-5 text-primary" /> Accent color
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Pick an accent palette. Updates the entire UI instantly.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {(Object.keys(ACCENTS) as AccentKey[]).map((key) => {
            const a = ACCENTS[key];
            const active = accent === key;
            return (
              <motion.button
                key={key}
                whileTap={{ scale: 0.97 }}
                onClick={() => setAccent(key)}
                className={`group relative rounded-xl border p-4 text-left transition-all ${active ? "border-primary shadow-elegant" : "border-border hover:border-primary/40"}`}
              >
                <div className="h-16 w-full rounded-lg" style={{ background: a.hero }} />
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm font-medium">{a.label}</span>
                  {active && <Check className="h-4 w-4 text-primary" />}
                </div>
              </motion.button>
            );
          })}
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Bell className="h-5 w-5 text-primary" /> Notifications
        </h2>
        <div className="mt-4 space-y-3">
          {[
            { label: "High-risk prediction alerts", desc: "Notify me when a patient's risk score is above 70%." },
            { label: "Weekly summary", desc: "Get a summary of your predictions every Monday." },
            { label: "New feature announcements", desc: "Get notified about product updates." },
          ].map((n, i) => (
            <div key={n.label} className="flex items-center justify-between rounded-lg border border-border p-4">
              <div>
                <div className="text-sm font-medium">{n.label}</div>
                <div className="text-xs text-muted-foreground">{n.desc}</div>
              </div>
              <Switch defaultChecked={i === 0} />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Shield className="h-5 w-5 text-primary" /> Security
        </h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium">Password</div>
            <div className="text-xs text-muted-foreground">Change your password to keep your account secure.</div>
          </div>
          <a href="/forgot-password"><Button variant="outline">Reset password</Button></a>
        </div>
      </Card>
    </div>
  );
}
