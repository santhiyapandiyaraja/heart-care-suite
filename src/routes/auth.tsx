import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { motion } from "framer-motion";
import { Activity, Heart, Loader2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const searchSchema = z.object({
  mode: z.enum(["login", "register"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign in — HeartCare" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-gradient-hero/5 flex items-center justify-center px-4 py-12">
      <div className="absolute inset-0 -z-10 bg-gradient-hero opacity-[0.04]" />
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
        <Card className="overflow-hidden shadow-elegant border-primary/10">
          <div className="border-b border-border/60 bg-gradient-primary p-6 text-primary-foreground">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <div className="text-lg font-bold">HeartCare Clinical</div>
                <div className="text-xs text-primary-foreground/80">Secure clinician & patient portal</div>
              </div>
            </div>
          </div>
          <div className="p-6">
            <Tabs defaultValue={mode === "register" ? "register" : "login"} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Sign in</TabsTrigger>
                <TabsTrigger value="register">Create account</TabsTrigger>
              </TabsList>
              <TabsContent value="login" className="mt-6"><LoginForm /></TabsContent>
              <TabsContent value="register" className="mt-6"><RegisterForm /></TabsContent>
            </Tabs>
          </div>
        </Card>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          <Heart className="mr-1 inline h-3 w-3 text-medical" />
          Protected by row-level security. Clinical decision support only.
        </p>
      </div>
    </div>
  );
}

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email").max(255),
  password: z.string().min(6, "Min 6 characters").max(72),
});

function LoginForm() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({ email: "", password: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back");
    navigate({ to: "/dashboard" });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" required
          value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" autoComplete="current-password" required
          value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
      </div>
      <Button type="submit" disabled={busy} className="w-full bg-gradient-primary shadow-soft">
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Sign in
      </Button>
      <div className="text-center">
        <Link to="/forgot-password" className="text-xs text-primary hover:underline">
          Forgot your password?
        </Link>
      </div>
    </form>
  );
}

const registerSchema = z.object({
  full_name: z.string().trim().min(2, "Full name required").max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8, "Min 8 characters").max(72),
  role: z.enum(["patient", "doctor", "admin"]),
});

function RegisterForm() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState({
    full_name: "", email: "", phone: "", password: "", role: "patient" as "patient" | "doctor" | "admin",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          full_name: parsed.data.full_name,
          phone: parsed.data.phone,
          role: parsed.data.role,
        },
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Account created — welcome to HeartCare");
    navigate({ to: "/dashboard" });
  };

  return (
    <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={submit} className="space-y-4">
      <div>
        <Label htmlFor="fn">Full name</Label>
        <Input id="fn" required value={values.full_name} onChange={(e) => setValues({ ...values, full_name: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="em">Email</Label>
          <Input id="em" type="email" required value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="ph">Phone</Label>
          <Input id="ph" value={values.phone} onChange={(e) => setValues({ ...values, phone: e.target.value })} />
        </div>
      </div>
      <div>
        <Label>Role</Label>
        <Select value={values.role} onValueChange={(v) => setValues({ ...values, role: v as typeof values.role })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="patient">Patient</SelectItem>
            <SelectItem value="doctor">Doctor</SelectItem>
            <SelectItem value="admin">Administrator</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="pw">Password</Label>
        <Input id="pw" type="password" autoComplete="new-password" required
          value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
        <p className="mt-1 text-xs text-muted-foreground">Minimum 8 characters</p>
      </div>
      <Button type="submit" disabled={busy} className="w-full bg-gradient-primary shadow-soft">
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Create account
      </Button>
    </motion.form>
  );
}
