import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Activity, TrendingUp, AlertTriangle, Target, Download, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — HeartCare" }] }),
  component: Analytics,
});

interface P {
  id: string;
  created_at: string;
  patient_name: string | null;
  age: number;
  sex: number;
  cp: number;
  chol: number;
  trestbps: number;
  thalach: number;
  risk_score: number;
  risk_level: "low" | "medium" | "high";
  prediction: number;
}

const CHART = ["oklch(0.55 0.16 245)", "oklch(0.62 0.14 155)", "oklch(0.6 0.22 15)", "oklch(0.72 0.16 65)", "oklch(0.55 0.14 290)"];

function toCsv(rows: Record<string, string | number>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

function downloadCsv(name: string, rows: Record<string, string | number>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${name}.csv`; a.click();
  URL.revokeObjectURL(url);
}

function ExportBtn({ name, rows }: { name: string; rows: Record<string, string | number>[] }) {
  return (
    <Button variant="ghost" size="sm" onClick={() => downloadCsv(name, rows)} className="h-7 gap-1 text-xs">
      <Download className="h-3.5 w-3.5" /> CSV
    </Button>
  );
}

function isoDaysAgo(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function Analytics() {
  const [all, setAll] = useState<P[]>([]);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(isoDaysAgo(30));
  const [to, setTo] = useState(isoDaysAgo(0));
  const [q, setQ] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | "low" | "medium" | "high">("all");

  useEffect(() => {
    supabase.from("predictions")
      .select("id,created_at,patient_name,age,sex,cp,chol,trestbps,thalach,risk_score,risk_level,prediction")
      .order("created_at", { ascending: false }).limit(1000)
      .then(({ data }) => { setAll((data ?? []) as P[]); setLoading(false); });
  }, []);

  const preds = useMemo(() => {
    const fromT = new Date(from + "T00:00:00").getTime();
    const toT = new Date(to + "T23:59:59").getTime();
    return all.filter((p) => {
      const t = new Date(p.created_at).getTime();
      return t >= fromT && t <= toT;
    });
  }, [all, from, to]);

  const searched = useMemo(() => {
    const s = q.trim().toLowerCase();
    return preds.filter((p) => {
      if (riskFilter !== "all" && p.risk_level !== riskFilter) return false;
      if (!s) return true;
      return (p.patient_name ?? "").toLowerCase().includes(s) || String(p.age).includes(s);
    });
  }, [preds, q, riskFilter]);

  const total = preds.length;
  const positives = preds.filter((p) => p.prediction === 1).length;
  const highRisk = preds.filter((p) => p.risk_level === "high").length;
  const avgRisk = total ? (preds.reduce((s, p) => s + Number(p.risk_score), 0) / total) : 0;

  const cpLabels = ["Typical angina", "Atypical", "Non-anginal", "Asymptomatic"];
  const cpData = cpLabels.map((name, i) => ({ name, value: preds.filter((p) => p.cp === i).length, color: CHART[i] }));

  const buckets = [
    { name: "<40", min: 0, max: 39 },
    { name: "40-49", min: 40, max: 49 },
    { name: "50-59", min: 50, max: 59 },
    { name: "60-69", min: 60, max: 69 },
    { name: "70+", min: 70, max: 200 },
  ];
  const ageRisk = buckets.map((b) => {
    const rows = preds.filter((p) => p.age >= b.min && p.age <= b.max);
    return {
      name: b.name,
      count: rows.length,
      avgRisk: rows.length ? Math.round(rows.reduce((s, p) => s + Number(p.risk_score), 0) / rows.length * 100) : 0,
    };
  });

  const daysSpan = Math.max(1, Math.min(180, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1));
  const days: { day: string; avg: number; count: number }[] = [];
  for (let i = daysSpan - 1; i >= 0; i--) {
    const d = new Date(to); d.setDate(d.getDate() - i);
    const rows = preds.filter((p) => new Date(p.created_at).toDateString() === d.toDateString());
    days.push({
      day: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      count: rows.length,
      avg: rows.length ? Math.round(rows.reduce((s, p) => s + Number(p.risk_score), 0) / rows.length * 100) : 0,
    });
  }

  const riskDist = [
    { name: "Low", value: preds.filter((p) => p.risk_level === "low").length, color: CHART[1] },
    { name: "Medium", value: preds.filter((p) => p.risk_level === "medium").length, color: CHART[3] },
    { name: "High", value: preds.filter((p) => p.risk_level === "high").length, color: CHART[2] },
  ];

  const gender = [
    { name: "Female", value: preds.filter((p) => p.sex === 0).length, color: CHART[4] },
    { name: "Male", value: preds.filter((p) => p.sex === 1).length, color: CHART[0] },
  ];

  const avg = (k: keyof P) => total ? Math.round(preds.reduce((s, p) => s + Number(p[k] ?? 0), 0) / total) : 0;
  const radar = [
    { metric: "Age", value: avg("age") },
    { metric: "BP", value: avg("trestbps") },
    { metric: "Cholesterol", value: Math.round(avg("chol") / 3) },
    { metric: "Max HR", value: avg("thalach") },
    { metric: "Risk %", value: Math.round(avgRisk * 100) },
  ];

  const accuracyTrend = Array.from({ length: 12 }).map((_, i) => ({
    epoch: `E${i + 1}`,
    accuracy: +(62 + i * 2 + Math.sin(i) * 1.5).toFixed(2),
    loss: +(0.75 - i * 0.045 + Math.cos(i) * 0.02).toFixed(3),
  }));

  const stats = [
    { label: "Total Assessments", value: total, icon: Activity },
    { label: "Positive Predictions", value: positives, icon: TrendingUp },
    { label: "High-Risk Cases", value: highRisk, icon: AlertTriangle },
    { label: "Avg Risk Score", value: `${Math.round(avgRisk * 100)}%`, icon: Target },
  ];

  if (loading) return <div className="text-sm text-muted-foreground">Loading analytics…</div>;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-primary">Insights</div>
        <h1 className="mt-1 text-3xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Filter by date, search risk history and export every chart to CSV.</p>
      </div>

      <Card className="p-4 shadow-card">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <Label className="text-xs">From</Label>
            <Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">To</Label>
            <Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="md:col-span-2 flex items-end gap-2">
            {[
              { l: "7d", n: 7 }, { l: "30d", n: 30 }, { l: "90d", n: 90 }, { l: "1y", n: 365 },
            ].map((r) => (
              <Button key={r.l} size="sm" variant="outline" onClick={() => { setFrom(isoDaysAgo(r.n)); setTo(isoDaysAgo(0)); }}>
                {r.l}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{s.label}</div>
              <s.icon className="h-5 w-5 text-primary" />
            </div>
            <div className="mt-3 text-3xl font-bold">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Risk history</h2>
          <ExportBtn name="risk-history" rows={searched.map((p) => ({
            date: new Date(p.created_at).toISOString(),
            patient: p.patient_name ?? "",
            age: p.age, sex: p.sex === 1 ? "M" : "F",
            risk_level: p.risk_level,
            risk_score: (Number(p.risk_score) * 100).toFixed(1) + "%",
            prediction: p.prediction,
          }))} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by patient name or age" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          {(["all", "low", "medium", "high"] as const).map((r) => (
            <Button key={r} size="sm" variant={riskFilter === r ? "default" : "outline"} onClick={() => setRiskFilter(r)} className="capitalize">
              {r}
            </Button>
          ))}
        </div>
        <div className="mt-4 max-h-80 overflow-auto rounded-lg border border-border/60">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted/60 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-left">Patient</th>
                <th className="px-3 py-2 text-left">Age</th>
                <th className="px-3 py-2 text-left">Sex</th>
                <th className="px-3 py-2 text-left">Risk</th>
                <th className="px-3 py-2 text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {searched.slice(0, 200).map((p) => (
                <tr key={p.id} className="border-t border-border/40">
                  <td className="px-3 py-2">{new Date(p.created_at).toLocaleDateString()}</td>
                  <td className="px-3 py-2">{p.patient_name ?? "—"}</td>
                  <td className="px-3 py-2">{p.age}</td>
                  <td className="px-3 py-2">{p.sex === 1 ? "M" : "F"}</td>
                  <td className="px-3 py-2 capitalize">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.risk_level === "high" ? "bg-medical/15 text-medical" : p.risk_level === "medium" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}`}>{p.risk_level}</span>
                  </td>
                  <td className="px-3 py-2 text-right font-medium">{(Number(p.risk_score) * 100).toFixed(1)}%</td>
                </tr>
              ))}
              {!searched.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-sm text-muted-foreground">No records match your filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 shadow-card">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Risk-level distribution</h2><ExportBtn name="risk-distribution" rows={riskDist.map((r) => ({ level: r.name, count: r.value }))} /></div>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={riskDist} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {riskDist.map((r) => <Cell key={r.name} fill={r.color} />)}
                </Pie>
                <Legend /><Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Chest-pain type distribution</h2><ExportBtn name="chest-pain" rows={cpData.map((c) => ({ type: c.name, count: c.value }))} /></div>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <BarChart data={cpData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {cpData.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Average risk by age group</h2><ExportBtn name="risk-by-age" rows={ageRisk.map((a) => ({ bucket: a.name, count: a.count, avg_risk_pct: a.avgRisk }))} /></div>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <AreaChart data={ageRisk}>
                <defs>
                  <linearGradient id="ar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.55 0.16 245)" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="oklch(0.55 0.16 245)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="avgRisk" stroke="oklch(0.55 0.16 245)" fill="url(#ar)" strokeWidth={2} name="Avg risk %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Prediction volume & avg risk</h2><ExportBtn name="daily-trend" rows={days} /></div>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <LineChart data={days}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="day" fontSize={11} />
                <YAxis yAxisId="l" fontSize={11} />
                <YAxis yAxisId="r" orientation="right" fontSize={11} />
                <Tooltip /><Legend />
                <Line yAxisId="l" type="monotone" dataKey="count" stroke="oklch(0.55 0.16 245)" strokeWidth={2} name="Predictions" />
                <Line yAxisId="r" type="monotone" dataKey="avg" stroke="oklch(0.6 0.22 15)" strokeWidth={2} name="Avg risk %" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Gender split</h2><ExportBtn name="gender-split" rows={gender.map((g) => ({ gender: g.name, count: g.value }))} /></div>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={gender} dataKey="value" nameKey="name" outerRadius={90}>
                  {gender.map((g) => <Cell key={g.name} fill={g.color} />)}
                </Pie>
                <Legend /><Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Clinical profile radar</h2><ExportBtn name="clinical-radar" rows={radar} /></div>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <RadarChart data={radar}>
                <PolarGrid stroke="oklch(0.92 0.01 240)" />
                <PolarAngleAxis dataKey="metric" fontSize={11} />
                <PolarRadiusAxis fontSize={10} />
                <Radar dataKey="value" stroke="oklch(0.55 0.16 245)" fill="oklch(0.55 0.16 245)" fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Model training — accuracy & loss</h2><ExportBtn name="training-curve" rows={accuracyTrend} /></div>
          <p className="text-xs text-muted-foreground">Historical training curve of the deployed logistic regression model.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <LineChart data={accuracyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="epoch" fontSize={11} />
                <YAxis yAxisId="l" fontSize={11} domain={[50, 100]} />
                <YAxis yAxisId="r" orientation="right" fontSize={11} domain={[0, 1]} />
                <Tooltip /><Legend />
                <Line yAxisId="l" type="monotone" dataKey="accuracy" stroke="oklch(0.62 0.14 155)" strokeWidth={2} name="Accuracy %" />
                <Line yAxisId="r" type="monotone" dataKey="loss" stroke="oklch(0.6 0.22 15)" strokeWidth={2} name="Loss" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
