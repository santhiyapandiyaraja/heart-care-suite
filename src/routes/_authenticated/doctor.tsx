import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Stethoscope, Users, Heart, ClipboardList } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/doctor")({
  head: () => ({ meta: [{ title: "Doctor — HeartCare" }] }),
  component: DoctorPage,
});

interface P {
  id: string; user_id: string; patient_name: string | null;
  age: number; sex: number; risk_level: string; risk_score: number;
  created_at: string; notes: string | null;
}

function DoctorPage() {
  const { role, loading } = useAuth();
  const [preds, setPreds] = useState<P[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (role !== "doctor" && role !== "admin") return;
    supabase.from("predictions")
      .select("id,user_id,patient_name,age,sex,risk_level,risk_score,created_at,notes")
      .order("created_at", { ascending: false })
      .limit(300)
      .then(({ data }) => setPreds((data ?? []) as P[]));
  }, [role]);

  if (loading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (role !== "doctor" && role !== "admin") return <Navigate to="/dashboard" />;

  const filtered = preds.filter((p) => !q || (p.patient_name ?? "").toLowerCase().includes(q.toLowerCase()));
  const uniquePatients = new Set(preds.map((p) => p.user_id)).size;

  const stats = [
    { label: "Assigned Patients", value: uniquePatients, icon: Users },
    { label: "Total Reviews", value: preds.length, icon: ClipboardList },
    { label: "High Risk", value: preds.filter((p) => p.risk_level === "high").length, icon: Heart },
    { label: "Today", value: preds.filter((p) => new Date(p.created_at).toDateString() === new Date().toDateString()).length, icon: Stethoscope },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-primary">Physician</div>
        <h1 className="mt-1 text-3xl font-bold">Doctor dashboard</h1>
        <p className="text-sm text-muted-foreground">Review patient predictions, flag high-risk cases, and add clinical notes.</p>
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
          <h2 className="text-lg font-semibold">Patient assessments</h2>
          <Input placeholder="Search patient..." value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground border-b">
              <tr>
                <th className="text-left py-2 px-2">Patient</th>
                <th className="text-left py-2 px-2">Age/Sex</th>
                <th className="text-left py-2 px-2">Risk</th>
                <th className="text-left py-2 px-2">Score</th>
                <th className="text-left py-2 px-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/40">
                  <td className="py-3 px-2 font-medium">{p.patient_name || "Anonymous"}</td>
                  <td className="py-3 px-2 text-muted-foreground">{p.age}y / {p.sex === 1 ? "M" : "F"}</td>
                  <td className="py-3 px-2">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                      p.risk_level === "high" ? "bg-medical/10 text-medical" :
                      p.risk_level === "medium" ? "bg-warning/10 text-warning" : "bg-success/10 text-success"
                    }`}>{p.risk_level}</span>
                  </td>
                  <td className="py-3 px-2 font-semibold">{Math.round(Number(p.risk_score) * 100)}%</td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No records.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
