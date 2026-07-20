import { SiteHeader } from "@/components/site-header";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Activity, ArrowLeft, MapPin, Star, Award } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/doctors")({
  head: () => ({
    meta: [
      { title: "Our Cardiologists — HeartCare" },
      { name: "description", content: "Meet the board-certified cardiologists and clinical advisors behind HeartCare." },
      { property: "og:title", content: "Our Cardiologists — HeartCare" },
      { property: "og:description", content: "World-class cardiology experts guiding HeartCare's clinical decisions." },
    ],
  }),
  component: Doctors,
});

const team = [
  { name: "Dr. Priya Sharma", role: "Chief Cardiologist", exp: "22 yrs", tags: ["Interventional", "Preventive Cardiology"], city: "Mumbai", rating: 4.9 },
  { name: "Dr. Michael Chen", role: "Electrophysiologist", exp: "17 yrs", tags: ["Arrhythmia", "Pacemakers"], city: "San Francisco", rating: 4.8 },
  { name: "Dr. Aisha Rahman", role: "Cardiac Surgeon", exp: "19 yrs", tags: ["Bypass", "Valve Repair"], city: "Dubai", rating: 4.9 },
  { name: "Dr. Rafael Ortiz", role: "Preventive Cardiologist", exp: "14 yrs", tags: ["Lipidology", "Lifestyle"], city: "Madrid", rating: 4.7 },
  { name: "Dr. Naomi Park", role: "Non-Invasive Cardiologist", exp: "12 yrs", tags: ["Echo", "Nuclear Cardiology"], city: "Seoul", rating: 4.8 },
  { name: "Dr. Elena Rossi", role: "Heart Failure Specialist", exp: "16 yrs", tags: ["HF", "Transplant"], city: "Milan", rating: 4.9 },
];

function Doctors() {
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
          <Award className="h-3.5 w-3.5" /> Board-certified cardiologists
        </div>
        <h1 className="mt-6 text-4xl md:text-5xl font-bold tracking-tight">Meet our clinical team</h1>
        <p className="mt-4 mx-auto max-w-2xl text-muted-foreground">
          Every HeartCare model is reviewed by practicing cardiologists. Here are the specialists behind the platform.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {team.map((d, i) => (
            <motion.div key={d.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
              <Card className="overflow-hidden shadow-card hover:shadow-elegant transition-shadow">
                <div className="h-24 bg-gradient-primary" />
                <div className="p-6 -mt-10">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-background border-4 border-background shadow-elegant text-2xl font-bold text-primary">
                    {d.name.split(" ").slice(-2).map((s) => s[0]).join("")}
                  </div>
                  <div className="mt-4 text-center">
                    <div className="text-lg font-bold">{d.name}</div>
                    <div className="text-sm text-primary">{d.role}</div>
                    <div className="mt-1 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {d.city} • {d.exp}
                      <span className="mx-1">•</span>
                      <Star className="h-3 w-3 fill-warning text-warning" /> {d.rating}
                    </div>
                    <div className="mt-3 flex flex-wrap justify-center gap-1">
                      {d.tags.map((t) => <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>)}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
