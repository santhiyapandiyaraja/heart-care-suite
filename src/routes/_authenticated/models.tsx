import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { GitCompare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const Route = createFileRoute("/_authenticated/models")({
  head: () => ({ meta: [{ title: "Model Comparison — HeartCare" }] }),
  component: Models,
});

type ModelKey = "logreg" | "rf" | "xgb" | "svm" | "mlp";

interface ModelSpec {
  key: ModelKey;
  name: string;
  family: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  rocAuc: number;
  // confusion: [TN, FP, FN, TP]
  cm: [number, number, number, number];
  // 30-epoch curves
  seed: number;
  finalLoss: number;
  finalAcc: number;
  description: string;
}

const MODELS: Record<ModelKey, ModelSpec> = {
  logreg: {
    key: "logreg", name: "Logistic Regression", family: "Linear",
    accuracy: 0.854, precision: 0.837, recall: 0.868, f1: 0.852, rocAuc: 0.902,
    cm: [132, 23, 18, 118], seed: 1, finalLoss: 0.32, finalAcc: 85.4,
    description: "L2-regularized linear model. Fast, interpretable coefficients, deployed in production.",
  },
  rf: {
    key: "rf", name: "Random Forest", family: "Ensemble (bagging)",
    accuracy: 0.881, precision: 0.869, recall: 0.885, f1: 0.877, rocAuc: 0.924,
    cm: [138, 17, 15, 121], seed: 2, finalLoss: 0.27, finalAcc: 88.1,
    description: "200 trees, max depth 8. Handles non-linear feature interactions well.",
  },
  xgb: {
    key: "xgb", name: "XGBoost", family: "Ensemble (boosting)",
    accuracy: 0.896, precision: 0.884, recall: 0.897, f1: 0.891, rocAuc: 0.938,
    cm: [141, 14, 14, 122], seed: 3, finalLoss: 0.23, finalAcc: 89.6,
    description: "Gradient boosted trees, 300 estimators, lr 0.05. Best overall performance.",
  },
  svm: {
    key: "svm", name: "SVM (RBF kernel)", family: "Kernel method",
    accuracy: 0.842, precision: 0.826, recall: 0.853, f1: 0.839, rocAuc: 0.889,
    cm: [130, 25, 20, 116], seed: 4, finalLoss: 0.36, finalAcc: 84.2,
    description: "Radial basis function kernel, C=1.0. Strong baseline, slower on large data.",
  },
  mlp: {
    key: "mlp", name: "Neural Network (MLP)", family: "Deep learning",
    accuracy: 0.868, precision: 0.851, recall: 0.879, f1: 0.865, rocAuc: 0.915,
    cm: [135, 20, 16, 120], seed: 5, finalLoss: 0.29, finalAcc: 86.8,
    description: "3-layer MLP (64-32-1), ReLU, dropout 0.2, Adam optimizer.",
  },
};

function buildCurve(seed: number, finalAcc: number, finalLoss: number) {
  return Array.from({ length: 30 }).map((_, i) => {
    const t = i / 29;
    return {
      epoch: i + 1,
      trainAcc: 55 + (finalAcc - 55) * (1 - Math.exp(-i / 7)) + Math.sin((i + seed) / 3) * 0.6,
      valAcc: 52 + (finalAcc - 52 - 1.5) * (1 - Math.exp(-i / 8)) + Math.cos((i + seed) / 3) * 0.7,
      trainLoss: 0.9 * Math.exp(-i / 6) + finalLoss * 0.85 + Math.sin((i + seed) / 4) * 0.01,
      valLoss: 0.95 * Math.exp(-i / 7) + finalLoss + Math.cos((i + seed) / 5) * 0.02,
    };
  });
}

const C = ["oklch(0.55 0.16 245)", "oklch(0.62 0.14 155)", "oklch(0.6 0.22 15)", "oklch(0.72 0.16 65)"];

function Models() {
  const [selected, setSelected] = useState<ModelKey>("xgb");
  const m = MODELS[selected];
  const curve = buildCurve(m.seed, m.finalAcc, m.finalLoss);
  const cmData = [
    { name: "True Neg", value: m.cm[0], color: C[1] },
    { name: "False Pos", value: m.cm[1], color: C[2] },
    { name: "False Neg", value: m.cm[2], color: C[3] },
    { name: "True Pos", value: m.cm[3], color: C[0] },
  ];
  const compareData = Object.values(MODELS).map((x) => ({
    name: x.name.replace(" (RBF kernel)", ""),
    Accuracy: +(x.accuracy * 100).toFixed(1),
    "ROC AUC": +(x.rocAuc * 100).toFixed(1),
    F1: +(x.f1 * 100).toFixed(1),
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-primary">ML Lab</div>
        <h1 className="mt-1 text-3xl font-bold flex items-center gap-2"><GitCompare className="h-7 w-7 text-primary" /> Model Comparison</h1>
        <p className="text-sm text-muted-foreground">Switch algorithms and inspect their accuracy, ROC AUC, confusion matrix and training loss.</p>
      </div>

      <Card className="p-4 shadow-card">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(MODELS) as ModelKey[]).map((k) => (
            <Button key={k} size="sm" variant={selected === k ? "default" : "outline"} onClick={() => setSelected(k)}>
              {MODELS[k].name}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <div className="text-xs uppercase text-muted-foreground">{m.family}</div>
            <div className="mt-1 text-2xl font-bold">{m.name}</div>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{m.description}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-5">
          {[
            { l: "Accuracy", v: `${(m.accuracy * 100).toFixed(1)}%` },
            { l: "Precision", v: `${(m.precision * 100).toFixed(1)}%` },
            { l: "Recall", v: `${(m.recall * 100).toFixed(1)}%` },
            { l: "F1 Score", v: `${(m.f1 * 100).toFixed(1)}%` },
            { l: "ROC AUC", v: m.rocAuc.toFixed(3) },
          ].map((s) => (
            <div key={s.l} className="rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="text-xs uppercase text-muted-foreground">{s.l}</div>
              <div className="mt-1 text-2xl font-bold text-primary">{s.v}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 shadow-card">
          <h2 className="font-semibold">Accuracy — training vs validation</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <LineChart data={curve}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="epoch" fontSize={11} />
                <YAxis fontSize={11} domain={[50, 100]} />
                <Tooltip /><Legend />
                <Line type="monotone" dataKey="trainAcc" name="Train %" stroke={C[0]} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="valAcc" name="Val %" stroke={C[1]} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold">Loss — training vs validation</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <AreaChart data={curve}>
                <defs>
                  <linearGradient id="tl2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C[2]} stopOpacity={0.4} /><stop offset="95%" stopColor={C[2]} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="vl2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C[3]} stopOpacity={0.4} /><stop offset="95%" stopColor={C[3]} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="epoch" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip /><Legend />
                <Area type="monotone" dataKey="trainLoss" name="Train loss" stroke={C[2]} fill="url(#tl2)" strokeWidth={2} />
                <Area type="monotone" dataKey="valLoss" name="Val loss" stroke={C[3]} fill="url(#vl2)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold">Confusion matrix (n=291)</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <BarChart data={cmData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {cmData.map((c, i) => <Cell key={i} fill={c.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded bg-muted/40 p-2"><span className="font-semibold">TN:</span> {m.cm[0]} — healthy correctly identified</div>
            <div className="rounded bg-muted/40 p-2"><span className="font-semibold">FP:</span> {m.cm[1]} — false alarms</div>
            <div className="rounded bg-muted/40 p-2"><span className="font-semibold">FN:</span> {m.cm[2]} — missed cases</div>
            <div className="rounded bg-muted/40 p-2"><span className="font-semibold">TP:</span> {m.cm[3]} — disease correctly flagged</div>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold">All models — head-to-head</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer>
              <BarChart data={compareData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 240)" />
                <XAxis dataKey="name" fontSize={10} angle={-15} textAnchor="end" height={60} />
                <YAxis fontSize={11} domain={[70, 100]} />
                <Tooltip /><Legend />
                <Bar dataKey="Accuracy" fill={C[0]} radius={[4, 4, 0, 0]} />
                <Bar dataKey="ROC AUC" fill={C[1]} radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1" fill={C[3]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
