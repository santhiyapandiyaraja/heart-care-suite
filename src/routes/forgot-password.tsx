import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { ArrowLeft, Loader2, Mail, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — HeartCare" }] }),
  component: ForgotPassword,
});

const schema = z.object({ email: z.string().trim().email("Invalid email").max(255) });

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("Password reset email sent");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 -z-10 bg-gradient-hero opacity-[0.04]" />
      <div className="w-full max-w-md">
        <Link to="/auth" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
        <Card className="overflow-hidden shadow-elegant border-primary/10">
          <div className="border-b border-border/60 bg-gradient-primary p-6 text-primary-foreground">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <div className="text-lg font-bold">Reset your password</div>
                <div className="text-xs text-primary-foreground/80">We'll email you a secure reset link</div>
              </div>
            </div>
          </div>
          <div className="p-6">
            {sent ? (
              <div className="text-center py-6">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
                  <Mail className="h-7 w-7 text-success" />
                </div>
                <h3 className="mt-4 font-semibold">Check your inbox</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  If an account exists for <span className="font-medium">{email}</span>, a password reset link is on the way.
                </p>
                <Link to="/auth"><Button variant="outline" className="mt-6">Back to sign in</Button></Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email address</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@hospital.com" />
                </div>
                <Button type="submit" disabled={busy} className="w-full bg-gradient-primary shadow-soft">
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Send reset link
                </Button>
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
