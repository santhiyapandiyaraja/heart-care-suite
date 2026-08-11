import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Loader2, Activity, Printer, RotateCcw, Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  predictHeartDisease, CHEST_PAIN_TYPES, RESTECG_TYPES, SLOPE_TYPES, THAL_TYPES,
  type HeartInput, type HeartResult,
} from "@/lib/heart-model";
import { toast } from "sonner";
import { exportPredictionPdf } from "@/lib/pdf-export";
import { RecommendationPanel } from "@/components/recommendation-panel";

export const Route = createFileRoute("/_authenticated/prediction")({
  head: () => ({ meta: [{ title: "New Prediction — HeartCare" }] }),
  component: PredictionPage,
});

const empty = {
  patient_name: "", age: "54", sex: "1", cp: "0", trestbps: "130", chol: "220",
  fbs: "0", restecg: "0", thalach: "150", exang: "0", oldpeak: "1.0",
  slope: "1", ca: "0", thal: "2",
};

function PredictionPage() {
  const { user } = useAuth();
  const [values, setValues] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<(HeartResult & { input: HeartInput; patientName: string; savedAt: string }) | null>(null);

  const set = (k: keyof typeof values, v: string) => setValues((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);

    const input: HeartInput = {
      age: +values.age, sex: +values.sex as 0 | 1, cp: +values.cp as 0,
      trestbps: +values.trestbps, chol: +values.chol, fbs: +values.fbs as 0 | 1,
      restecg: +values.restecg as 0 | 1 | 2, thalach: +values.thalach, exang: +values.exang as 0 | 1,
      oldpeak: parseFloat(values.oldpeak), slope: +values.slope as 0 | 1 | 2,
      ca: +values.ca as 0, thal: +values.thal as 0,
    };

    // small artificial delay for perceived "analysis"
    await new Promise((r) => setTimeout(r, 900));
    const r = predictHeartDisease(input);

    const { error } = await supabase.from("predictions").insert({
      user_id: user.id,
      patient_name: values.patient_name || null,
      ...input,
      risk_score: r.probability,
      prediction: r.prediction,
      risk_level: r.riskLevel,
      model_version: r.modelVersion,
    });

    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Prediction saved to history");
    setResult({ ...r, input, patientName: values.patient_name || "Anonymous patient", savedAt: new Date().toISOString() });
  };

  const reset = () => { setResult(null); setValues(empty); };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <div className="text-xs font-medium uppercase tracking-wider text-primary">Clinical Assessment</div>
        <h1 className="mt-1 text-3xl font-bold">Heart Disease Risk Prediction</h1>
        <p className="text-sm text-muted-foreground">Enter 13 clinical parameters. All fields are required.</p>
      </div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Card className="p-6 shadow-card md:p-8">
              <form onSubmit={submit} className="space-y-6">
                <div>
                  <Label htmlFor="pn">Patient name <span className="text-muted-foreground">(optional)</span></Label>
                  <Input id="pn" value={values.patient_name} onChange={(e) => set("patient_name", e.target.value)} placeholder="e.g. John Doe" />
                </div>

                <Section title="Demographics">
                  <NumField label="Age (years)" v={values.age} onChange={(v) => set("age", v)} min={18} max={120} />
                  <SelectField label="Sex" v={values.sex} onChange={(v) => set("sex", v)}
                    options={[{ value: "1", label: "Male" }, { value: "0", label: "Female" }]} />
                </Section>

                <Section title="Symptoms & Vitals">
                  <SelectField label="Chest pain type" v={values.cp} onChange={(v) => set("cp", v)}
                    options={CHEST_PAIN_TYPES.map((c) => ({ value: String(c.value), label: c.label }))} />
                  <NumField label="Resting BP (mm Hg)" v={values.trestbps} onChange={(v) => set("trestbps", v)} min={80} max={220} />
                  <NumField label="Cholesterol (mg/dl)" v={values.chol} onChange={(v) => set("chol", v)} min={100} max={600} />
                  <SelectField label="Fasting blood sugar > 120" v={values.fbs} onChange={(v) => set("fbs", v)}
                    options={[{ value: "0", label: "No" }, { value: "1", label: "Yes" }]} />
                </Section>

                <Section title="ECG & Exercise">
                  <SelectField label="Resting ECG" v={values.restecg} onChange={(v) => set("restecg", v)}
                    options={RESTECG_TYPES.map((c) => ({ value: String(c.value), label: c.label }))} />
                  <NumField label="Max heart rate" v={values.thalach} onChange={(v) => set("thalach", v)} min={60} max={220} />
                  <SelectField label="Exercise-induced angina" v={values.exang} onChange={(v) => set("exang", v)}
                    options={[{ value: "0", label: "No" }, { value: "1", label: "Yes" }]} />
                  <NumField label="Oldpeak (ST depression)" v={values.oldpeak} onChange={(v) => set("oldpeak", v)} min={0} max={10} step="0.1" />
                  <SelectField label="Slope of ST segment" v={values.slope} onChange={(v) => set("slope", v)}
                    options={SLOPE_TYPES.map((c) => ({ value: String(c.value), label: c.label }))} />
                  <SelectField label="Major vessels (CA)" v={values.ca} onChange={(v) => set("ca", v)}
                    options={[0, 1, 2, 3, 4].map((n) => ({ value: String(n), label: String(n) }))} />
                  <SelectField label="Thalassemia" v={values.thal} onChange={(v) => set("thal", v)}
                    options={THAL_TYPES.map((c) => ({ value: String(c.value), label: c.label }))} />
                </Section>

                <div className="flex justify-end gap-3 border-t pt-6">
                  <Link to="/dashboard"><Button variant="outline" type="button">Cancel</Button></Link>
                  <Button type="submit" disabled={busy} size="lg" className="bg-gradient-primary shadow-elegant">
                    {busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…</> :
                     <><Activity className="mr-2 h-4 w-4" /> Run prediction</>}
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        ) : (
          <ResultView key="res" r={result} onReset={reset} />
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
  );
}

function NumField({ label, v, onChange, min, max, step }: { label: string; v: string; onChange: (v: string) => void; min?: number; max?: number; step?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type="number" value={v} onChange={(e) => onChange(e.target.value)} min={min} max={max} step={step} required />
    </div>
  );
}
function SelectField({ label, v, onChange, options }: { label: string; v: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div>
      <Label>{label}</Label>
      <Select value={v} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function ResultView({ r, onReset }: { r: HeartResult & { input: HeartInput; patientName: string; savedAt: string }; onReset: () => void }) {
  const pct = Math.round(r.probability * 100);
  const isRisk = r.prediction === 1;
  const toneBg = r.riskLevel === "high" ? "bg-gradient-medical" :
                 r.riskLevel === "medium" ? "bg-gradient-to-br from-warning to-warning/70" :
                 "bg-gradient-success";

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <Card className="overflow-hidden shadow-elegant">
        <div className={`${toneBg} p-8 text-primary-foreground`}>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider opacity-80">Result for</div>
              <div className="text-2xl font-bold">{r.patientName}</div>
              <div className="mt-1 text-xs opacity-80">{new Date(r.savedAt).toLocaleString()}</div>
            </div>
            <Heart className={`h-16 w-16 ${isRisk ? "heartbeat" : ""}`} />
          </div>
          <div className="mt-8 flex flex-wrap items-end gap-8">
            <div>
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4 }}
                className="text-7xl font-bold leading-none">
                {pct}<span className="text-3xl">%</span>
              </motion.div>
              <div className="mt-2 text-sm opacity-90">Predicted probability of heart disease</div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold uppercase">{r.riskLevel} risk</div>
              <div className="text-xs opacity-80 mt-1">Confidence {Math.round(r.confidence * 100)}%</div>
            </div>
          </div>
          <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/20">
            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.2 }}
              className="h-full bg-white/80" />
          </div>
        </div>
      </Card>

      <Card className="p-6 shadow-card">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">Clinical Interpretation</h3>
        <p className="mt-3 text-base leading-relaxed">
          {isRisk
            ? "The model classifies this patient profile as heart disease risk positive."
            : "The model classifies this patient profile as heart disease risk negative."}
        </p>
        <div className="mt-4 rounded-lg border-l-4 border-primary bg-primary/5 p-4 text-sm">
          <div className="font-semibold text-primary">Recommendation</div>
          <p className="mt-1 text-foreground/90">{r.recommendation}</p>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Model: logistic regression v1 · trained on Kaggle heart disease dataset · for clinical decision support only.
        </p>
      </Card>

      <RecommendationPanel result={r} input={r.input} patientName={r.patientName} />


      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={onReset}><RotateCcw className="mr-2 h-4 w-4" /> New assessment</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" /> Print</Button>
        <Button onClick={() => exportPredictionPdf(r)} className="bg-gradient-primary">
          <Download className="mr-2 h-4 w-4" /> Download PDF
        </Button>
      </div>
    </motion.div>
  );
}
