import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Users, ShieldCheck, Activity, AlertCircle, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — HeartCare" }] }),
  component: AdminPage,
});

interface Profile { id: string; full_name: string; email: string | null; phone: string | null; created_at: string; }
interface RoleRow { user_id: string; role: string; }
interface P { id: string; user_id: string; patient_name: string | null; risk_level: string; risk_score: number; created_at: string; }

function AdminPage() {
  const { role, loading } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [preds, setPreds] = useState<P[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (role !== "admin") return;
    Promise.all([
      supabase.from("profiles").select("id,full_name,email,phone,created_at").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id,role"),
      supabase.from("predictions").select("id,user_id,patient_name,risk_level,risk_score,created_at").order("created_at", { ascending: false }).limit(200),
    ]).then(([p, r, pr]) => {
      setProfiles((p.data ?? []) as Profile[]);
      setRoles((r.data ?? []) as RoleRow[]);
      setPreds((pr.data ?? []) as P[]);
    });
  }, [role]);

  if (loading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (role !== "admin") return <Navigate to="/dashboard" />;

  const roleFor = (uid: string) => roles.filter((r) => r.user_id === uid).map((r) => r.role);
  const filtered = profiles.filter((p) => !q ||
    p.full_name.toLowerCase().includes(q.toLowerCase()) ||
    (p.email ?? "").toLowerCase().includes(q.toLowerCase()));

  const stats = [
    { label: "Total Users", value: profiles.length, icon: Users },
    { label: "Doctors", value: roles.filter((r) => r.role === "doctor").length, icon: ShieldCheck },
    { label: "Predictions", value: preds.length, icon: Activity },
    { label: "High-Risk", value: preds.filter((p) => p.risk_level === "high").length, icon: AlertCircle },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-primary">Administrator</div>
        <h1 className="mt-1 text-3xl font-bold">Admin dashboard</h1>
        <p className="text-sm text-muted-foreground">Manage users, roles, and monitor system-wide activity.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase text-muted-foreground">{s.label}</div>
              <s.icon className="h-5 w-5 text-primary" />
            </div>
            <div className="mt-3 text-3xl font-bold">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">User management</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search users..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-64" />
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground border-b">
              <tr><th className="text-left py-2 px-2">Name</th><th className="text-left py-2 px-2">Email</th><th className="text-left py-2 px-2">Roles</th><th className="text-left py-2 px-2">Joined</th></tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/40">
                  <td className="py-3 px-2 font-medium">{p.full_name || "—"}</td>
                  <td className="py-3 px-2 text-muted-foreground">{p.email}</td>
                  <td className="py-3 px-2">
                    <div className="flex flex-wrap gap-1">
                      {roleFor(p.id).map((r) => (
                        <Badge key={r} variant={r === "admin" ? "default" : "secondary"} className="capitalize">{r}</Badge>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h2 className="text-lg font-semibold">Recent system-wide predictions</h2>
        <div className="mt-4 divide-y">
          {preds.slice(0, 10).map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-medium">{p.patient_name || "Anonymous"}</div>
                <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{Math.round(Number(p.risk_score) * 100)}%</div>
                <div className={`text-xs capitalize ${p.risk_level === "high" ? "text-medical" : p.risk_level === "medium" ? "text-warning" : "text-success"}`}>{p.risk_level}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
