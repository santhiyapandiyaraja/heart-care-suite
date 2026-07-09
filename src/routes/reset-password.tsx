import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Activity, Loader2, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Set new password — HeartCare" }] }),
  component: ResetPassword,
});

const schema = z.object({
  password: z.string().min(8, "Min 8 characters").max(72),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: "Passwords must match", path: ["confirm"] });

function ResetPassword() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [values, setValues] = useState({ password: "", confirm: "" });

  useEffect(() => {
    // Supabase populates the session from the recovery link automatically.
    supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Password updated");
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 -z-10 bg-gradient-hero opacity-[0.04]" />
      <div className="w-full max-w-md">
        <Card className="overflow-hidden shadow-elegant border-primary/10">
          <div className="border-b border-border/60 bg-gradient-primary p-6 text-primary-foreground">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <div className="text-lg font-bold">Set a new password</div>
                <div className="text-xs text-primary-foreground/80">Choose a strong password to secure your account</div>
              </div>
            </div>
          </div>
          <div className="p-6">
            {!ready ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                <KeyRound className="mx-auto h-8 w-8 text-muted-foreground/40" />
                <p className="mt-3">Open this page from the reset email link to continue.</p>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label htmlFor="pw">New password</Label>
                  <Input id="pw" type="password" autoComplete="new-password" required
                    value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="cf">Confirm password</Label>
                  <Input id="cf" type="password" autoComplete="new-password" required
                    value={values.confirm} onChange={(e) => setValues({ ...values, confirm: e.target.value })} />
                </div>
                <Button type="submit" disabled={busy} className="w-full bg-gradient-primary shadow-soft">
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Update password
                </Button>
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
