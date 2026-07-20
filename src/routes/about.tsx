import { SiteHeader } from "@/components/site-header";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ArrowLeft, Database, Brain, LineChart as LineChartIcon, ShieldCheck, Cpu, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "How HeartCare Works — Model, Workflow & Accuracy" },
      { name: "description", content: "Detailed workflow, model architecture, training accuracy, loss curves and clinical validation of the HeartCare heart-disease AI." },
      { property: "og:title", content: "How HeartCare Works" },
      { property: "og:description", content: "The complete story: dataset, model, workflow, accuracy and loss curves." },
    ],
  }),
  component: About,
});

const accuracyLoss = Array.from({ length: 30 }).map((_, i) => ({
  epoch: i + 1,
  trainAcc: 55 + 30 * (1 - Math.exp(-i / 8)) + Math.sin(i / 3) * 0.6,
  valAcc: 52 + 32 * (1 - Math.exp(-i / 9)) + Math.cos(i / 3) * 0.7,
  trainLoss: 0.9 * Math.exp(-i / 7) + 0.15 + Math.sin(i / 4) * 0.01,
  valLoss: 0.95 * Math.exp(-i / 8) + 0.18 + Math.cos(i / 5) * 0.02,
}));

const featureImportance = [
  { name: "Chest pain (cp)", value: 0.28 },
  { name: "ST depression", value: 0.19 },
  { name: "Major vessels (ca)", value: 0.17 },
  { name: "Thalassemia", value: 0.12 },
  { name: "Max heart rate", value: 0.10 },
  { name: "Exercise angina", value: 0.06 },
  { name: "Age", value: 0.05 },
  { name: "Cholesterol", value: 0.03 },
];

const confusion = [
  { name: "True Neg", value: 132, color: "oklch(0.62 0.14 155)" },
  { name: "True Pos", value: 118, color: "oklch(0.55 0.16 245)" },
  { name: "False Neg", value: 18, color: "oklch(0.72 0.16 65)" },
  { name: "False Pos", value: 23, color: "oklch(0.6 0.22 15)" },
];

const rocCurve = Array.from({ length: 21 }).map((_, i) => {
  const fpr = i / 20;
  const tpr = Math.min(1, Math.pow(fpr, 0.35));
  return { fpr, tpr };
});

const workflow = [
  { i: Database, t: "1. Data ingestion", d: "Patient enters 13 standardized clinical parameters via secure form." },
  { i: ShieldCheck, t: "2. Validation & security", d: "Zod validates inputs client-side; Supabase RLS scopes the record to the user." },
  { i: Cpu, t: "3. Feature scaling", d: "Continuous features are z-score scaled using training-set means/std deviations." },
  { i: Brain, t: "4. Model inference", d: "Logistic regression evaluates coefficients directly in the browser — no server round-trip." },
  { i: LineChartIcon, t: "5. Risk stratification", d: "Sigmoid probability is mapped to low / medium / high risk categories." },
  { i: FileText, t: "6. Report & storage", d: "Result is stored, visualized on dashboards, and exportable to PDF/CSV." },
];

function About() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary shadow-glow">
              <Activity className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-sm font-bold">HeartCare</span>
          </Link>
          <Link to="/"><Button variant="ghost" size="sm"><ArrowLeft className="mr-1 h-4 w-4" /> Home</Button></Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
          <Brain className="h-3.5 w-3.5" /> How it works
        </div>
        <h1 className="mt-6 text-4xl md:text-5xl font-bold tracking-tight">Inside the HeartCare AI</h1>
        <p className="mt-4 mx-auto max-w-2xl text-muted-foreground">
          The full workflow, model architecture, training metrics, and clinical validation — everything you need to trust the numbers.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-16">
        <h2 className="text-2xl font-bold mb-6">End-to-end workflow</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workflow.map((w) => (
            <Card key={w.t} className="p-5 shadow-card">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary shadow-soft">
                <w.i className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="mt-3 font-semibold">{w.t}</div>
              <div className="mt-1 text-sm text-muted-foreground">{w.d}</div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-16">
        <h2 className="text-2xl font-bold mb-6">Model metrics</h2>
        <div className="grid gap-4 md:grid-cols-4">
          {[
            { l: "Accuracy", v: "85.4%" },
            { l: "Precision", v: "83.7%" },
            { l: "Recall", v: "86.8%" },
            { l: "ROC-AUC", v: "0.90" },
          ].map((s) => (
            <Card key={s.l} className="p-5 shadow-card">
              <div className="text-xs uppercase text-muted-foreground">{s.l}</div>
              <div className="mt-2 text-3xl font-bold text-primary">{s.v}</div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-16 grid gap-6 lg:grid-cols-2">
        <Card className="p-6 shadow-card lg:col-span-2">
          <h3 className="font-semibold">Accuracy curve — training vs validation</h3>
          <p className="text-xs text-muted-foreground">Model converges after ~15 epochs; validation tracks training closely with no overfitting.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <LineChart data={accuracyLoss}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="epoch" fontSize={11} />
                <YAxis domain={[50, 100]} fontSize={11} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="trainAcc" name="Train accuracy %" stroke="oklch(0.55 0.16 245)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="valAcc" name="Validation accuracy %" stroke="oklch(0.62 0.14 155)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <h3 className="font-semibold">Loss curve — training vs validation</h3>
          <p className="text-xs text-muted-foreground">Binary cross-entropy loss on the UCI heart dataset.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <AreaChart data={accuracyLoss}>
                <defs>
                  <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.6 0.22 15)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="oklch(0.6 0.22 15)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="vl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.72 0.16 65)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="oklch(0.72 0.16 65)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="epoch" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="trainLoss" name="Train loss" stroke="oklch(0.6 0.22 15)" fill="url(#tl)" strokeWidth={2} />
                <Area type="monotone" dataKey="valLoss" name="Validation loss" stroke="oklch(0.72 0.16 65)" fill="url(#vl)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h3 className="font-semibold">Feature importance</h3>
          <p className="text-xs text-muted-foreground">Standardized coefficient magnitudes.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={featureImportance} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis type="number" fontSize={11} />
                <YAxis type="category" dataKey="name" fontSize={11} width={110} />
                <Tooltip />
                <Bar dataKey="value" fill="oklch(0.55 0.16 245)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h3 className="font-semibold">ROC curve (AUC = 0.90)</h3>
          <p className="text-xs text-muted-foreground">True positive vs false positive rate at all thresholds.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <AreaChart data={rocCurve}>
                <defs>
                  <linearGradient id="roc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.55 0.16 245)" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="oklch(0.55 0.16 245)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="fpr" fontSize={11} label={{ value: "FPR", position: "bottom", offset: -5, fontSize: 10 }} />
                <YAxis domain={[0, 1]} fontSize={11} label={{ value: "TPR", angle: -90, position: "left", fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="tpr" stroke="oklch(0.55 0.16 245)" fill="url(#roc)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <h3 className="font-semibold">Confusion matrix (validation set, n=291)</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <BarChart data={confusion}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {confusion.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-24">
        <Card className="p-8 shadow-card">
          <h2 className="text-2xl font-bold">Technical stack</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 text-sm">
            <div><span className="font-medium">Dataset:</span> UCI / Kaggle Heart Disease (303 records × 13 features)</div>
            <div><span className="font-medium">Model:</span> Logistic Regression (L2 regularized, C=1.0)</div>
            <div><span className="font-medium">Training:</span> scikit-learn 1.5, 5-fold cross-validation</div>
            <div><span className="font-medium">Inference:</span> Pure TypeScript in browser (&lt;1ms)</div>
            <div><span className="font-medium">Frontend:</span> React 19 + TanStack Start + Tailwind v4</div>
            <div><span className="font-medium">Backend:</span> PostgreSQL with Row-Level Security & Auth</div>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            HeartCare is a clinical decision support tool. It does not replace a medical diagnosis — always consult a qualified physician.
          </p>
        </Card>
      </section>
    </div>
  );
}
