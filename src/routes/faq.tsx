import { SiteHeader } from "@/components/site-header";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ArrowLeft, HelpCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — HeartCare" },
      { name: "description", content: "Frequently asked questions about HeartCare's AI heart disease prediction: accuracy, privacy, clinical use, and more." },
    ],
  }),
  component: FAQ,
});

const faqs = [
  { q: "How accurate is the HeartCare AI model?", a: "The deployed logistic regression model reaches ~85% accuracy and 0.90 ROC-AUC on the UCI heart disease validation set. See the About page for full metrics." },
  { q: "Is HeartCare a medical device or diagnosis?", a: "No. HeartCare is a clinical decision support tool. It does not replace a physician's diagnosis — always consult a qualified cardiologist for medical decisions." },
  { q: "Where is my health data stored?", a: "All patient data is stored in an encrypted Postgres database with row-level security. You (and clinicians you grant access to) are the only ones who can read your records." },
  { q: "How long does a prediction take?", a: "Under one second. The model runs client-side in your browser, so no clinical data ever leaves your device for inference." },
  { q: "What clinical parameters does it use?", a: "13 standard clinical inputs: age, sex, chest pain type, resting BP, cholesterol, fasting blood sugar, resting ECG, max heart rate, exercise-induced angina, ST depression, slope, number of major vessels, and thalassemia." },
  { q: "Can I export my results?", a: "Yes — every assessment can be exported as a formatted PDF report or downloaded from the history page as CSV for spreadsheets or EHR upload." },
  { q: "Do I need to be a doctor to use HeartCare?", a: "No. Patients, physicians, and administrators each have a dedicated dashboard with role-appropriate permissions." },
  { q: "How do I reset my password?", a: "On the sign-in page, click 'Forgot password' and we'll email you a secure reset link." },
  { q: "Is HeartCare free?", a: "Yes, the core clinical assessment and history features are free for individual users." },
  { q: "Which browsers are supported?", a: "The latest versions of Chrome, Safari, Firefox, and Edge on desktop and mobile." },
];

function FAQ() {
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

      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
            <HelpCircle className="h-3.5 w-3.5" /> FAQ
          </div>
          <h1 className="mt-6 text-4xl md:text-5xl font-bold tracking-tight">Frequently asked questions</h1>
          <p className="mt-4 mx-auto max-w-2xl text-muted-foreground">Everything you might want to know about HeartCare.</p>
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
      </section>
    </div>
  );
}
