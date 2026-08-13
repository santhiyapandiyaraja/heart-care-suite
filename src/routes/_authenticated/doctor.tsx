import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Stethoscope, Users, Heart, ClipboardList, Phone, PhoneCall, IndianRupee } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { EMERGENCY_LINE } from "@/lib/clinic-team";

export const Route = createFileRoute("/_authenticated/doctor")({
  head: () => ({ meta: [{ title: "Doctor — HeartCare" }] }),
  component: DoctorPage,
});

interface P {
  id: string; user_id: string; patient_name: string | null;
  age: number; sex: number; risk_level: string; risk_score: number;
  created_at: string; notes: string | null;
  trestbps: number | null; chol: number | null;
}

interface C {
  id: string; patient_name: string | null; patient_phone: string | null;
  doctor_name: string; amount_inr: number; status: string;
  risk_level: string | null; created_at: string;
}

const RISK_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

function riskClass(level: string | null) {
  return level === "high" ? "bg-medical/10 text-medical"
    : level === "medium" ? "bg-warning/10 text-warning"
      : "bg-success/10 text-success";
}

function DoctorPage() {
  const { role, loading } = useAuth();
  const [preds, setPreds] = useState<P[]>([]);
  const [phones, setPhones] = useState<Record<string, { phone: string | null; name: string | null }>>({});
  const [consults, setConsults] = useState<C[]>([]);
  const [q, setQ] = useState("");
  const [onlyHigh, setOnlyHigh] = useState(false);

  useEffect(() => {
    if (role !== "doctor" && role !== "admin") return;
    supabase.from("predictions")
      .select("id,user_id,patient_name,age,sex,risk_level,risk_score,created_at,notes,trestbps,chol")
      .order("created_at", { ascending: false })
      .limit(300)
      .then(async ({ data }) => {
        const rows = (data ?? []) as P[];
        setPreds(rows);
        const ids = Array.from(new Set(rows.map((r) => r.user_id)));
        if (ids.length) {
          const { data: profs } = await supabase.from("profiles").select("id, phone, full_name").in("id", ids);
          const map: Record<string, { phone: string | null; name: string | null }> = {};
          (profs ?? []).forEach((p) => { map[p.id] = { phone: p.phone, name: p.full_name }; });
          setPhones(map);
        }
      });

    supabase.from("consultations")
      .select("id,patient_name,patient_phone,doctor_name,amount_inr,status,risk_level,created_at")
      .order("created_at", { ascending: false }).limit(100)
      .then(({ data }) => setConsults((data ?? []) as C[]));
  }, [role]);

  if (loading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (role !== "doctor" && role !== "admin") return <Navigate to="/dashboard" />;

  const filtered = preds
    .filter((p) => !q || (p.patient_name ?? "").toLowerCase().includes(q.toLowerCase()))
    .filter((p) => !onlyHigh || p.risk_level === "high")
    .sort((a, b) => (RISK_ORDER[a.risk_level] ?? 3) - (RISK_ORDER[b.risk_level] ?? 3));

  const uniquePatients = new Set(preds.map((p) => p.user_id)).size;
  const highRisk = preds.filter((p) => p.risk_level === "high");
  // One priority-call entry per patient, most severe & most recent first.
  const callQueue = highRisk.filter((p, i, arr) => arr.findIndex((x) => x.user_id === p.user_id) === i).slice(0, 6);

  const stats = [
    { label: "Assigned Patients", value: uniquePatients, icon: Users },
    { label: "Total Reviews", value: preds.length, icon: ClipboardList },
    { label: "High Risk", value: highRisk.length, icon: Heart },
    { label: "Paid Consults", value: consults.filter((c) => c.status === "paid").length, icon: IndianRupee },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-primary">Physician</div>
          <h1 className="mt-1 text-3xl font-bold">Doctor dashboard</h1>
          <p className="text-sm text-muted-foreground">Review patient predictions, call high-risk patients directly, and track consultations.</p>
        </div>
        <Button asChild variant="outline" className="gap-1.5">
          <a href={`tel:${EMERGENCY_LINE}`}><PhoneCall className="h-4 w-4" /> Emergency line</a>
        </Button>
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

      <Card className="border-medical/30 p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-medical" />
          <h2 className="text-lg font-semibold">Priority call queue — high risk</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Patients whose latest assessment flagged a high probability of heart disease.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {callQueue.map((p) => {
            const prof = phones[p.user_id];
            const tel = prof?.phone;
            return (
              <div key={p.id} className="rounded-lg border border-border bg-secondary/30 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium">{p.patient_name || prof?.name || "Anonymous"}</div>
                    <div className="text-xs text-muted-foreground">{p.age}y / {p.sex === 1 ? "M" : "F"} · BP {p.trestbps ?? "—"} · Chol {p.chol ?? "—"}</div>
                  </div>
                  <Badge className="bg-medical/10 text-medical hover:bg-medical/10">{Math.round(Number(p.risk_score) * 100)}%</Badge>
                </div>
                <Button asChild size="sm" className="mt-3 w-full gap-1.5" disabled={!tel}>
                  {tel
                    ? <a href={`tel:${tel}`}><Phone className="h-4 w-4" /> Call {tel}</a>
                    : <span><Phone className="h-4 w-4" /> No phone on file</span>}
                </Button>
              </div>
            );
          })}
          {callQueue.length === 0 && <div className="text-sm text-muted-foreground">No high-risk patients right now.</div>}
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Patient assessments</h2>
          <div className="flex items-center gap-2">
            <Button variant={onlyHigh ? "default" : "outline"} size="sm" onClick={() => setOnlyHigh((v) => !v)}>High risk only</Button>
            <Input placeholder="Search patient..." value={q} onChange={(e) => setQ(e.target.value)} className="w-56" />
          </div>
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
                <th className="text-left py-2 px-2">Contact</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const tel = phones[p.user_id]?.phone;
                return (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/40">
                    <td className="py-3 px-2 font-medium">{p.patient_name || phones[p.user_id]?.name || "Anonymous"}</td>
                    <td className="py-3 px-2 text-muted-foreground">{p.age}y / {p.sex === 1 ? "M" : "F"}</td>
                    <td className="py-3 px-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${riskClass(p.risk_level)}`}>{p.risk_level}</span>
                    </td>
                    <td className="py-3 px-2 font-semibold">{Math.round(Number(p.risk_score) * 100)}%</td>
                    <td className="py-3 px-2 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</td>
                    <td className="py-3 px-2">
                      {tel ? (
                        <Button asChild size="sm" variant="ghost" className="gap-1.5">
                          <a href={`tel:${tel}`}><Phone className="h-4 w-4" /> Call</a>
                        </Button>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No records.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h2 className="text-lg font-semibold">Consultation bookings</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground border-b">
              <tr>
                <th className="text-left py-2 px-2">Patient</th>
                <th className="text-left py-2 px-2">Doctor</th>
                <th className="text-left py-2 px-2">Fee</th>
                <th className="text-left py-2 px-2">Payment</th>
                <th className="text-left py-2 px-2">Risk</th>
                <th className="text-left py-2 px-2">Booked</th>
                <th className="text-left py-2 px-2">Call</th>
              </tr>
            </thead>
            <tbody>
              {consults.map((c) => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-secondary/40">
                  <td className="py-3 px-2 font-medium">{c.patient_name || "Anonymous"}</td>
                  <td className="py-3 px-2 text-muted-foreground">{c.doctor_name}</td>
                  <td className="py-3 px-2">₹{c.amount_inr}</td>
                  <td className="py-3 px-2">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${c.status === "paid" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{c.status}</span>
                  </td>
                  <td className="py-3 px-2 capitalize">{c.risk_level ?? "—"}</td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString()}</td>
                  <td className="py-3 px-2">
                    {c.patient_phone ? (
                      <Button asChild size="sm" variant="ghost" className="gap-1.5">
                        <a href={`tel:${c.patient_phone}`}><Phone className="h-4 w-4" /> Call</a>
                      </Button>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </td>
                </tr>
              ))}
              {consults.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No consultations yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
