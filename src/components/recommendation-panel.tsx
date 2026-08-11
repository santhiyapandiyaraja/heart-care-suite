import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Volume2, Pause, Play, RotateCcw, Square, Lightbulb } from "lucide-react";
import type { HeartInput, HeartResult } from "@/lib/heart-model";
import { buildAdvice, LANGUAGES, type LangCode } from "@/lib/recommendations";

interface Props {
  result: HeartResult;
  input: HeartInput;
  patientName: string;
}

export function RecommendationPanel({ result, input, patientName }: Props) {
  const [lang, setLang] = useState<LangCode>("en");
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  const advice = useMemo(
    () => buildAdvice(result.riskLevel, input, patientName, lang),
    [result.riskLevel, input, patientName, lang],
  );

  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    return () => { if (supported) window.speechSynthesis.cancel(); };
  }, [supported]);

  useEffect(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  }, [lang, supported]);

  const speak = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(advice.spoken);
    u.lang = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-US";
    u.rate = 0.95;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang === u.lang)
      ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith(lang));
    if (voice) u.voice = voice;
    u.onend = () => { setSpeaking(false); setPaused(false); };
    u.onerror = () => { setSpeaking(false); setPaused(false); };
    utterRef.current = u;
    window.speechSynthesis.speak(u);
    setSpeaking(true);
    setPaused(false);
  };

  const togglePause = () => {
    if (!supported) return;
    if (paused) { window.speechSynthesis.resume(); setPaused(false); }
    else { window.speechSynthesis.pause(); setPaused(true); }
  };

  const stop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  };

  return (
    <Card className="p-6 shadow-card">
      <div className="flex items-center gap-2">
        <Lightbulb className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold uppercase tracking-wider text-primary">
          {advice.title}
        </h3>
      </div>

      <p className="mt-3 text-base leading-relaxed text-foreground/90">{advice.summary}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {advice.sections.map((s) => (
          <div key={s.key} className="rounded-lg border border-border/70 bg-secondary/30 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden className="text-lg">{s.emoji}</span>
              {s.heading}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
          </div>
        ))}
      </div>

      {advice.flags.length > 0 && (
        <ul className="mt-4 space-y-1.5 rounded-lg border-l-4 border-warning bg-warning/10 p-4 text-sm">
          {advice.flags.map((f, i) => <li key={i}>• {f}</li>)}
        </ul>
      )}

      <div className="mt-6 flex flex-wrap items-end gap-3 border-t pt-5">
        <div className="w-48">
          <Label>{advice.languageLabel}</Label>
          <Select value={lang} onValueChange={(v) => setLang(v as LangCode)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={speak} className="bg-gradient-primary" disabled={!supported}>
            <Volume2 className="mr-2 h-4 w-4" /> {advice.listenLabel}
          </Button>
          <Button type="button" variant="outline" onClick={togglePause} disabled={!supported || !speaking}>
            {paused ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}
            {paused ? advice.resumeLabel : advice.pauseLabel}
          </Button>
          <Button type="button" variant="outline" onClick={speak} disabled={!supported}>
            <RotateCcw className="mr-2 h-4 w-4" /> {advice.replayLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={stop} disabled={!supported || !speaking}>
            <Square className="mr-2 h-4 w-4" /> {advice.stopLabel}
          </Button>
        </div>
      </div>

      {!supported && (
        <p className="mt-3 text-xs text-muted-foreground">
          Voice playback is not supported in this browser.
        </p>
      )}
    </Card>
  );
}
