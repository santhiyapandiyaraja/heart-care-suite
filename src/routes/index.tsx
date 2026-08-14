import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Activity, Heart, ShieldCheck, Stethoscope, TrendingUp, Users, ArrowRight, CheckCircle2,
  Award, Quote, Star, BookOpen, HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShareButton } from "@/components/share-button";
import { EmergencyAssistance } from "@/components/emergency-assistance";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HeartCare — AI Heart Disease Prediction System" },
      { name: "description", content: "Clinical-grade heart disease risk assessment powered by machine learning. Trusted by clinicians for accurate cardiovascular predictions." },
    ],
  }),
  component: Landing,
});

const doctors = [
  { name: "Dr. Priya Sharma", role: "Chief Cardiologist", city: "Mumbai", tags: ["Interventional"] },
  { name: "Dr. Michael Chen", role: "Electrophysiologist", city: "San Francisco", tags: ["Arrhythmia"] },
  { name: "Dr. Aisha Rahman", role: "Cardiac Surgeon", city: "Dubai", tags: ["Bypass"] },
  { name: "Dr. Rafael Ortiz", role: "Preventive Cardiologist", city: "Madrid", tags: ["Lifestyle"] },
];

const testimonials = [
  { name: "Dr. Sarah L.", role: "Cardiologist, Mercy Hospital", text: "HeartCare has become part of our screening workflow. The risk stratification is intuitive and the PDF reports slot right into our EHR.", stars: 5 },
  { name: "James P.", role: "Patient", text: "I found out my risk was elevated before any symptoms. My doctor adjusted my treatment and I feel better than ever.", stars: 5 },
  { name: "Dr. Ahmed K.", role: "Preventive Medicine", text: "The transparency of the model — with feature importance and validation metrics — is exactly what evidence-based clinicians need.", stars: 5 },
];

const faqs = [
  { q: "How accurate is the model?", a: "~85% accuracy and 0.90 ROC-AUC on the UCI heart-disease validation set." },
  { q: "Is my data private?", a: "Every record is scoped to your account with row-level security. Inference runs client-side." },
  { q: "Is this a medical diagnosis?", a: "No — HeartCare is a clinical decision support tool. Always consult a cardiologist for diagnosis." },
  { q: "Can I export reports?", a: "Yes, every assessment can be exported as a PDF or CSV." },
];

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
          <nav className="hidden gap-6 text-sm font-medium md:flex">
            <a href="#features" className="text-muted-foreground hover:text-foreground">Features</a>
            <Link to="/doctors" className="text-muted-foreground hover:text-foreground">Doctors</Link>
            <Link to="/prevention" className="text-muted-foreground hover:text-foreground">Prevention</Link>
            <Link to="/about" className="text-muted-foreground hover:text-foreground">How it works</Link>
            <Link to="/faq" className="text-muted-foreground hover:text-foreground">FAQ</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ShareButton />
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
              <Link to="/about"><Button size="lg" variant="outline"><BookOpen className="mr-1 h-4 w-4" /> How it works</Button></Link>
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

      {/* Doctors */}
      <section id="doctors" className="border-y border-border/60 bg-secondary/30">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-primary">Clinical team</div>
              <h2 className="mt-2 text-3xl font-bold md:text-4xl">Board-certified cardiologists</h2>
              <p className="mt-3 max-w-xl text-muted-foreground">Every HeartCare model is validated by practicing cardiologists across four continents.</p>
            </div>
            <Link to="/doctors"><Button variant="outline">Meet the full team <ArrowRight className="ml-1 h-4 w-4" /></Button></Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {doctors.map((d) => (
              <Card key={d.name} className="overflow-hidden shadow-card">
                <div className="h-20 bg-gradient-primary" />
                <div className="p-5 -mt-8">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-background border-4 border-background shadow-elegant text-lg font-bold text-primary">
                    {d.name.split(" ").slice(-2).map((s) => s[0]).join("")}
                  </div>
                  <div className="mt-3 text-center">
                    <div className="font-bold">{d.name}</div>
                    <div className="text-xs text-primary">{d.role}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{d.city}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary">Testimonials</div>
          <h2 className="mt-3 text-3xl font-bold md:text-4xl">Trusted by clinicians & patients</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <motion.div key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
              <Card className="h-full p-6 shadow-card">
                <Quote className="h-6 w-6 text-primary/30" />
                <p className="mt-4 text-sm leading-relaxed text-foreground">"{t.text}"</p>
                <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4">
                  <div>
                    <div className="text-sm font-semibold">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{t.role}</div>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.stars }).map((_, k) => <Star key={k} className="h-3.5 w-3.5 fill-warning text-warning" />)}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Prevention teaser */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
        <Card className="overflow-hidden shadow-card">
          <div className="grid gap-8 p-10 md:grid-cols-2 md:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
                <Award className="h-3.5 w-3.5" /> Prevention guide
              </div>
              <h2 className="mt-4 text-3xl font-bold">80% of heart disease is preventable</h2>
              <p className="mt-3 text-muted-foreground">Discover exactly what to do — and what to avoid — to keep your cardiovascular system healthy, based on the latest clinical guidelines.</p>
              <Link to="/prevention" className="mt-6 inline-block">
                <Button size="lg" className="bg-gradient-success shadow-soft">Read the prevention guide <ArrowRight className="ml-1 h-4 w-4" /></Button>
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {["🥗 Eat well", "🏃 Move daily", "🚭 Don't smoke", "😴 Sleep 7-9h", "🧘 Manage stress", "❤️ Know your numbers"].map((s) => (
                <div key={s} className="rounded-xl bg-secondary/60 p-4 text-center text-sm font-medium">{s}</div>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-6 pb-20">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
            <HelpCircle className="h-3.5 w-3.5" /> Common questions
          </div>
          <h2 className="mt-4 text-3xl font-bold md:text-4xl">Frequently asked questions</h2>
        </div>
        <Card className="mt-10 p-6 shadow-card">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem key={i} value={`q-${i}`}>
                <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
        <div className="mt-6 text-center">
          <Link to="/faq" className="text-sm text-primary hover:underline">See all FAQs →</Link>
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

      <EmergencyAssistance />

      <footer className="border-t border-border/60 py-10 text-sm text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6">
          <p>© {new Date().getFullYear()} HeartCare Clinical Suite. Decision support only — not a diagnosis.</p>
          <div className="flex gap-5 text-xs">
            <Link to="/about" className="hover:text-foreground">How it works</Link>
            <Link to="/doctors" className="hover:text-foreground">Doctors</Link>
            <Link to="/prevention" className="hover:text-foreground">Prevention</Link>
            <Link to="/faq" className="hover:text-foreground">FAQ</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
