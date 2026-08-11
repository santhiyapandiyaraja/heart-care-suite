import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Volume2, Pause, Play, RotateCcw, Square, Lightbulb } from "lucide-react";
import type { HeartInput, HeartResult } from "@/lib/heart-model";
import { buildAdvice, LANGUAGES, type LangCode } from "@/lib/recommendations";
import { useTextToSpeech } from "@/hooks/use-text-to-speech";

interface Props {
  result: HeartResult;
  input: HeartInput;
  patientName: string;
}

const LANG_NAMES: Record<string, string> = {
  en: "English", hi: "Hindi", ta: "Tamil", es: "Spanish", fr: "French",
};

export function RecommendationPanel({ result, input, patientName }: Props) {
  const [lang, setLang] = useState<LangCode>("en");
  const tts = useTextToSpeech();

  const advice = useMemo(
    () => buildAdvice(result.riskLevel, input, patientName, lang),
    [result.riskLevel, input, patientName, lang],
  );

  const locale = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-US";
  const langName = LANG_NAMES[lang] ?? lang;
  const rate = lang === "ta" ? 0.88 : 0.95;

  // stop playback whenever the language changes
  useEffect(() => {
    tts.stop();
    tts.setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const listen = () => tts.speak(advice.spoken, { locale, langName, rate });

  const voiceMissing = tts.supported && tts.voices.length > 0 && !tts.hasVoiceFor(locale, langName);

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
          <Button type="button" onClick={listen} className="bg-gradient-primary" disabled={!tts.supported}>
            <Volume2 className="mr-2 h-4 w-4" /> {advice.listenLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={tts.isPaused ? tts.resume : tts.pause}
            disabled={!tts.supported || !tts.isSpeaking}
          >
            {tts.isPaused ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}
            {tts.isPaused ? advice.resumeLabel : advice.pauseLabel}
          </Button>
          <Button type="button" variant="outline" onClick={listen} disabled={!tts.supported}>
            <RotateCcw className="mr-2 h-4 w-4" /> {advice.replayLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={tts.stop} disabled={!tts.supported || !tts.isSpeaking}>
            <Square className="mr-2 h-4 w-4" /> {advice.stopLabel}
          </Button>
        </div>
      </div>

      {tts.isSpeaking && tts.totalChunks > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Speaking part {tts.currentChunk} of {tts.totalChunks}
          {tts.isPaused ? " (paused)" : ""}
        </p>
      )}

      {tts.error && (
        <p className="mt-3 rounded-md border-l-4 border-warning bg-warning/10 p-3 text-xs">{tts.error}</p>
      )}

      {!tts.error && voiceMissing && (
        <p className="mt-3 text-xs text-muted-foreground">
          {langName} voice is not available on this device/browser. Please enable a {langName} ({locale}) voice
          or use the server-side {langName} TTS fallback.
        </p>
      )}

      {!tts.supported && (
        <p className="mt-3 text-xs text-muted-foreground">
          Voice playback is not supported in this browser.
        </p>
      )}
    </Card>
  );
}
