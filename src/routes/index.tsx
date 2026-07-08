import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Activity, Heart, ShieldCheck, Stethoscope, TrendingUp, Users, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HeartCare — AI Heart Disease Prediction System" },
      { name: "description", content: "Clinical-grade heart disease risk assessment powered by machine learning. Trusted by clinicians for accurate cardiovascular predictions." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-primary shadow-glow">
              <Activity className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <div className="text-sm font-bold">HeartCare</div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Clinical Suite</div>
            </div>
          </Link>
          <nav className="hidden gap-8 text-sm font-medium md:flex">
            <a href="#features" className="text-muted-foreground hover:text-foreground">Features</a>
            <a href="#how" className="text-muted-foreground hover:text-foreground">How it works</a>
            <a href="#trust" className="text-muted-foreground hover:text-foreground">Trust</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
            <Link to="/auth" search={{ mode: "register" }}><Button size="sm" className="bg-gradient-primary shadow-soft">Get started</Button></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-hero opacity-[0.04]" />
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex flex-col justify-center">
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Clinical-grade ML • 85% accuracy
            </div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              AI-powered <span className="bg-gradient-primary bg-clip-text text-transparent">heart disease</span> risk assessment
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              HeartCare analyzes 13 clinical parameters to predict cardiovascular disease risk in seconds — trained on the UCI heart disease dataset and validated for clinical decision support.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" search={{ mode: "register" }}>
                <Button size="lg" className="bg-gradient-primary shadow-elegant">
                  Start free assessment <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
              <a href="#features"><Button size="lg" variant="outline">See features</Button></a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
              {["HIPAA-ready design", "Instant results", "PDF export", "Multi-role access"].map((t) => (
                <div key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-success" />{t}</div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.2 }} className="relative">
            <Card className="relative overflow-hidden border-primary/10 shadow-elegant">
              <div className="absolute inset-0 bg-gradient-hero opacity-[0.03]" />
              <div className="relative p-8">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">Risk Assessment</div>
                    <div className="mt-1 text-lg font-semibold">Patient #A-2841</div>
                  </div>
                  <Heart className="h-10 w-10 text-medical heartbeat" />
                </div>
                <div className="mb-4 flex items-end justify-between">
                  <div>
                    <div className="text-5xl font-bold text-success">12%</div>
                    <div className="mt-1 text-sm text-muted-foreground">Low risk</div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <div>Confidence</div><div className="font-semibold text-foreground">98.2%</div>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div initial={{ width: 0 }} animate={{ width: "12%" }} transition={{ duration: 1.2, delay: 0.6 }} className="h-full bg-gradient-success" />
                </div>
                <div className="mt-6 grid grid-cols-3 gap-3 text-center text-xs">
                  {[{ l: "BP", v: "128/82" }, { l: "Chol", v: "195" }, { l: "HR", v: "72" }].map((s) => (
                    <div key={s.l} className="rounded-lg bg-secondary/60 p-3">
                      <div className="text-muted-foreground">{s.l}</div>
                      <div className="mt-0.5 font-semibold">{s.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border/60 bg-secondary/40">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-12 md:grid-cols-4">
          {[
            { v: "85%", l: "Model Accuracy" },
            { v: "0.90", l: "ROC AUC" },
            { v: "13", l: "Clinical Features" },
            { v: "<1s", l: "Prediction Time" },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div className="text-3xl font-bold text-primary md:text-4xl">{s.v}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary">Platform</div>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Built for clinical workflows</h2>
          <p className="mt-4 text-muted-foreground">Everything a modern cardiology practice needs to screen, track, and follow up on cardiovascular risk.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            { i: Stethoscope, t: "Evidence-based ML", d: "Logistic regression trained on the UCI/Kaggle heart disease dataset with validated coefficients." },
            { i: TrendingUp, t: "Risk stratification", d: "Automatic low / medium / high risk categorization with confidence scoring." },
            { i: Users, t: "Role-based access", d: "Separate views for patients, physicians, and administrators — all with secure RLS." },
            { i: ShieldCheck, t: "Private by design", d: "Every prediction is scoped to the authenticated user through row-level security." },
            { i: Activity, t: "Full history", d: "Every prediction is stored, searchable, and exportable to PDF for records." },
            { i: Heart, t: "Instant results", d: "Client-side inference means results in under a second, no server round-trip." },
          ].map((f, idx) => (
            <motion.div
              key={f.t}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
            >
              <Card className="h-full border-border/60 p-6 shadow-card transition-shadow hover:shadow-elegant">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary shadow-soft">
                  <f.i className="h-5 w-5 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-semibold">{f.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="trust" className="mx-auto max-w-7xl px-6 pb-24">
        <Card className="overflow-hidden border-primary/20 bg-gradient-hero p-12 text-primary-foreground shadow-elegant">
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="text-3xl font-bold md:text-4xl">Ready to reduce cardiac risk?</h2>
              <p className="mt-4 text-primary-foreground/80">Create your free clinical account and run your first heart disease risk prediction in under 60 seconds.</p>
            </div>
            <div className="flex justify-end">
              <Link to="/auth" search={{ mode: "register" }}>
                <Button size="lg" variant="secondary" className="shadow-elegant">
                  Create free account <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} HeartCare Clinical Suite. For clinical decision support only — not a substitute for medical diagnosis.</p>
      </footer>
    </div>
  );
}
