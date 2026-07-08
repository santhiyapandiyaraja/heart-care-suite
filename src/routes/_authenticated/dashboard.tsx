import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Heart, Activity, TrendingUp, Users, ArrowRight, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — HeartCare" }] }),
  component: Dashboard,
});

interface Prediction {
  id: string;
  created_at: string;
  patient_name: string | null;
  risk_score: number;
  risk_level: "low" | "medium" | "high";
  prediction: number;
}

function Dashboard() {
  const { user, role } = useAuth();
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("predictions").select("id,created_at,patient_name,risk_score,risk_level,prediction")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data }) => { setPreds((data ?? []) as Prediction[]); setLoading(false); });
  }, []);

  const total = preds.length;
  const today = preds.filter((p) => new Date(p.created_at).toDateString() === new Date().toDateString()).length;
  const highRisk = preds.filter((p) => p.risk_level === "high").length;
  const avgRisk = total ? Math.round((preds.reduce((s, p) => s + Number(p.risk_score), 0) / total) * 100) : 0;

  const riskDist = [
    { name: "Low", value: preds.filter((p) => p.risk_level === "low").length, color: "oklch(0.62 0.14 155)" },
    { name: "Medium", value: preds.filter((p) => p.risk_level === "medium").length, color: "oklch(0.72 0.16 65)" },
    { name: "High", value: preds.filter((p) => p.risk_level === "high").length, color: "oklch(0.6 0.22 15)" },
  ];

  // Group by day (last 7)
  const days: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString(undefined, { weekday: "short" });
    const count = preds.filter((p) => new Date(p.created_at).toDateString() === d.toDateString()).length;
    days.push({ day: label, count });
  }

  const stats = [
    { label: "Total Predictions", value: total, icon: Activity, tone: "bg-gradient-primary" },
    { label: "Today", value: today, icon: TrendingUp, tone: "bg-gradient-success" },
    { label: "High Risk Alerts", value: highRisk, icon: AlertCircle, tone: "bg-gradient-medical" },
    { label: "Avg Risk Score", value: `${avgRisk}%`, icon: Users, tone: "bg-primary" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-primary">Overview</div>
          <h1 className="mt-1 text-3xl font-bold">Welcome back, {user?.email?.split("@")[0]}</h1>
          <p className="text-sm text-muted-foreground">Role: <span className="capitalize font-medium">{role ?? "…"}</span></p>
        </div>
        <Link to="/prediction">
          <Button size="lg" className="bg-gradient-primary shadow-elegant">
            <Heart className="mr-2 h-4 w-4" /> New prediction <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="relative overflow-hidden p-5 shadow-card">
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{s.label}</div>
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.tone} shadow-soft`}>
                  <s.icon className="h-4 w-4 text-primary-foreground" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold">{loading ? "…" : s.value}</div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 shadow-card lg:col-span-2">
          <h2 className="text-lg font-semibold">Predictions — last 7 days</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <BarChart data={days}>
                <XAxis dataKey="day" stroke="oklch(0.5 0.02 240)" fontSize={12} />
                <YAxis stroke="oklch(0.5 0.02 240)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid oklch(0.92 0.01 240)" }} />
                <Bar dataKey="count" fill="oklch(0.55 0.16 245)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6 shadow-card">
          <h2 className="text-lg font-semibold">Risk distribution</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={riskDist} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>
                  {riskDist.map((r) => <Cell key={r.name} fill={r.color} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent */}
      <Card className="p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent predictions</h2>
          <Link to="/history"><Button variant="ghost" size="sm">View all <ArrowRight className="ml-1 h-3 w-3" /></Button></Link>
        </div>
        <div className="mt-4 divide-y">
          {loading ? <div className="py-6 text-center text-sm text-muted-foreground">Loading…</div> :
           preds.length === 0 ? (
            <div className="py-10 text-center">
              <Heart className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">No predictions yet. Run your first assessment.</p>
              <Link to="/prediction"><Button className="mt-4 bg-gradient-primary">Start assessment</Button></Link>
            </div>
          ) : preds.slice(0, 6).map((p) => (
            <div key={p.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-medium">{p.patient_name || "Anonymous patient"}</div>
                <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-semibold">{Math.round(Number(p.risk_score) * 100)}%</div>
                  <div className={`text-xs capitalize ${
                    p.risk_level === "high" ? "text-medical" :
                    p.risk_level === "medium" ? "text-warning" : "text-success"
                  }`}>{p.risk_level}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
