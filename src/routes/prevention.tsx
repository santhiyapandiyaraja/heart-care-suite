import { SiteHeader } from "@/components/site-header";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Activity, Heart, Apple, Dumbbell, Cigarette, Wine, Moon, Smile, Droplet, Check, X, ArrowLeft, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/prevention")({
  head: () => ({
    meta: [
      { title: "Heart Disease Prevention — HeartCare" },
      { name: "description", content: "Evidence-based dos and don'ts to protect your heart. Diet, exercise, stress and lifestyle guidance from clinical guidelines." },
      { property: "og:title", content: "Prevent Heart Disease — HeartCare" },
      { property: "og:description", content: "What to do and what to avoid to keep your cardiovascular system healthy." },
    ],
  }),
  component: Prevention,
});

const dos = [
  { i: Apple, t: "Eat a Mediterranean-style diet", d: "Fruits, vegetables, whole grains, legumes, nuts, olive oil, and fish 2× a week." },
  { i: Dumbbell, t: "150 minutes of moderate exercise / week", d: "Brisk walking, cycling, swimming — plus strength training 2× a week." },
  { i: Moon, t: "Sleep 7–9 hours consistently", d: "Poor sleep raises blood pressure and inflammation." },
  { i: Smile, t: "Manage stress actively", d: "Meditation, breathing exercises, therapy, or hobbies you love." },
  { i: Droplet, t: "Monitor BP, cholesterol & glucose", d: "Know your numbers. Screen annually after 35 or earlier if at risk." },
  { i: Heart, t: "Stay socially connected", d: "Loneliness increases cardiac risk as much as smoking." },
];

const donts = [
  { i: Cigarette, t: "Don't smoke or vape", d: "Smoking damages arteries within minutes. Quitting halves risk within a year." },
  { i: Wine, t: "Don't over-drink alcohol", d: "Cap it at 1 drink/day for women, 2 for men. Zero is better." },
  { i: Apple, t: "Don't overload on saturated fat & salt", d: "Limit red/processed meat, fried foods, and sodium <2 g/day." },
  { i: Dumbbell, t: "Don't stay sedentary all day", d: "Every 2 hours of sitting adds risk. Stand and move every 30 min." },
  { i: Moon, t: "Don't ignore chest pain or shortness of breath", d: "Seek emergency care — every minute matters in a cardiac event." },
  { i: Smile, t: "Don't skip your medication", d: "BP and cholesterol drugs only work when taken consistently." },
];

interface LatestPrediction {
  risk_level: "low" | "medium" | "high";
  risk_score: number;
  trestbps: number; chol: number; fbs: number; exang: number; oldpeak: number; thalach: number; age: number;
}

const CHECKLIST: Record<"low" | "medium" | "high", { title: string; blurb: string; items: string[] }> = {
  low: {
    title: "Maintenance plan — keep the streak",
    blurb: "Your latest assessment came back low-risk. Lock in the habits that got you there.",
    items: [
      "Annual BP, cholesterol and glucose screening",
      "150 minutes of moderate cardio each week",
      "Mediterranean-style diet, minimal ultra-processed food",
      "7–9 hours of consistent sleep",
      "Reassess with HeartCare every 6 months",
    ],
  },
  medium: {
    title: "Action plan — reduce moderate risk",
    blurb: "Moderate risk detected. Book a clinical review and tighten the daily basics.",
    items: [
      "Schedule a cardiology consult within 4 weeks",
      "Home BP monitoring 2× a day for 2 weeks",
      "Cut sodium below 2 g/day and saturated fat below 10% of calories",
      "Add 2 strength sessions/week to your cardio routine",
      "Stop smoking / vaping; cap alcohol to 1 drink/day",
      "Reassess with HeartCare in 4 weeks",
    ],
  },
  high: {
    title: "Urgent plan — seek clinical care",
    blurb: "High risk detected. Do not wait: contact a physician this week.",
    items: [
      "Book an urgent cardiology appointment (this week)",
      "Complete a lipid panel, HbA1c and resting ECG",
      "Start / continue prescribed BP and statin therapy exactly as directed",
      "Daily BP + resting HR log to share with your doctor",
      "Stop smoking today — support via nicotine replacement / counseling",
      "Call emergency services immediately for chest pain, breathlessness, or fainting",
    ],
  },
};

function Prevention() {
  const { user } = useAuth();
  const [latest, setLatest] = useState<LatestPrediction | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("predictions")
      .select("risk_level,risk_score,trestbps,chol,fbs,exang,oldpeak,thalach,age")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => setLatest((data?.[0] ?? null) as LatestPrediction | null));
  }, [user]);

  const plan = latest ? CHECKLIST[latest.risk_level] : null;
  const flags: string[] = [];
  if (latest) {
    if (latest.trestbps >= 140) flags.push("Resting BP is elevated (≥140) — prioritise BP control.");
    if (latest.chol >= 240) flags.push("Cholesterol is high (≥240) — lipid panel and dietary review.");
    if (latest.fbs === 1) flags.push("Fasting glucose > 120 mg/dl — screen for diabetes.");
    if (latest.exang === 1) flags.push("Exercise-induced angina — avoid unsupervised strenuous exertion.");
    if (latest.oldpeak >= 2) flags.push("Significant ST depression — request further ischemia workup.");
    if (latest.thalach < 100) flags.push("Low max heart rate — discuss chronotropic response with cardiologist.");
  }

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
          <Heart className="h-3.5 w-3.5 text-medical heartbeat" /> Prevention guide
        </div>
        <h1 className="mt-6 text-4xl md:text-5xl font-bold tracking-tight">Protect your heart, one habit at a time</h1>
        <p className="mt-4 mx-auto max-w-2xl text-muted-foreground">
          Up to 80% of premature cardiovascular disease is preventable. Here's what the evidence says to do — and what to avoid.
        </p>
      </section>

      {plan && latest && (
        <section className="mx-auto max-w-6xl px-6 pb-12">
          <Card className={`p-6 shadow-elegant border-l-4 ${latest.risk_level === "high" ? "border-l-medical" : latest.risk_level === "medium" ? "border-l-warning" : "border-l-success"}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Sparkles className="h-3.5 w-3.5" /> Personalized for you
                </div>
                <h2 className="mt-2 text-2xl font-bold">{plan.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{plan.blurb}</p>
              </div>
              <div className="rounded-lg bg-muted/40 px-4 py-2 text-right">
                <div className="text-xs uppercase text-muted-foreground">Latest risk</div>
                <div className="text-2xl font-bold capitalize">{latest.risk_level}</div>
                <div className="text-xs text-muted-foreground">{(Number(latest.risk_score) * 100).toFixed(1)}%</div>
              </div>
            </div>
            <div className="mt-5 grid gap-2 md:grid-cols-2">
              {plan.items.map((it) => (
                <div key={it} className="flex items-start gap-2 rounded-lg bg-muted/30 p-3 text-sm">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                  <span>{it}</span>
                </div>
              ))}
            </div>
            {flags.length > 0 && (
              <div className="mt-5 rounded-lg border border-warning/30 bg-warning/5 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-warning">Flagged from your assessment</div>
                <ul className="mt-2 space-y-1 text-sm">
                  {flags.map((f) => <li key={f} className="flex gap-2"><span className="text-warning">•</span>{f}</li>)}
                </ul>
              </div>
            )}
          </Card>
        </section>
      )}

      {!latest && user && (
        <section className="mx-auto max-w-6xl px-6 pb-12">
          <Card className="p-5 shadow-card text-center text-sm text-muted-foreground">
            Run your first assessment to unlock a personalized prevention checklist.{" "}
            <Link to="/prediction" className="text-primary underline">Start now</Link>.
          </Card>
        </section>
      )}



      <section className="mx-auto max-w-6xl px-6 pb-20 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center gap-2 text-success">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10"><Check className="h-5 w-5" /></div>
            <h2 className="text-2xl font-bold">Do this</h2>
          </div>
          <div className="space-y-3">
            {dos.map((d, i) => (
              <motion.div key={d.t} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                <Card className="p-5 shadow-card border-l-4 border-l-success">
                  <div className="flex gap-4">
                    <d.i className="h-6 w-6 flex-shrink-0 text-success" />
                    <div>
                      <div className="font-semibold">{d.t}</div>
                      <div className="text-sm text-muted-foreground mt-1">{d.d}</div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-center gap-2 text-medical">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-medical/10"><X className="h-5 w-5" /></div>
            <h2 className="text-2xl font-bold">Avoid this</h2>
          </div>
          <div className="space-y-3">
            {donts.map((d, i) => (
              <motion.div key={d.t} initial={{ opacity: 0, x: 10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                <Card className="p-5 shadow-card border-l-4 border-l-medical">
                  <div className="flex gap-4">
                    <d.i className="h-6 w-6 flex-shrink-0 text-medical" />
                    <div>
                      <div className="font-semibold">{d.t}</div>
                      <div className="text-sm text-muted-foreground mt-1">{d.d}</div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-24">
        <Card className="overflow-hidden border-primary/20 bg-gradient-hero p-10 text-primary-foreground shadow-elegant text-center">
          <h2 className="text-3xl font-bold">Ready to know your risk?</h2>
          <p className="mt-3 text-primary-foreground/80">Run a free 60-second AI heart risk assessment.</p>
          <Link to="/auth" search={{ mode: "register" }} className="mt-6 inline-block">
            <Button size="lg" variant="secondary">Start assessment</Button>
          </Link>
        </Card>
      </section>
    </div>
  );
}
