import { useCallback, useEffect, useRef, useState } from "react";

const MIN_CHUNK = 100;
const MAX_CHUNK = 180;

/** Split text into sentence-based chunks of ~100-180 chars without losing characters. */
export function chunkText(text: string, max = MAX_CHUNK, min = MIN_CHUNK): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];

  // Sentence split keeping delimiters (latin + devanagari danda + tamil/bullet separators)
  const parts = clean
    .split(/(?<=[.!?;:।॥])\s+|(?=•)/g)
    .map((s) => s.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  for (const p of parts) {
    if (p.length <= max) { pieces.push(p); continue; }
    // split long sentence on commas / spaces without dropping characters
    let rest = p;
    while (rest.length > max) {
      const window = rest.slice(0, max);
      let cut = Math.max(window.lastIndexOf(", "), window.lastIndexOf(","));
      if (cut < min) cut = window.lastIndexOf(" ");
      if (cut < min) cut = max - 1;
      pieces.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) pieces.push(rest);
  }

  // merge tiny pieces up to min length
  const chunks: string[] = [];
  for (const piece of pieces) {
    const last = chunks[chunks.length - 1];
    if (last && last.length < min && (last + " " + piece).length <= max) {
      chunks[chunks.length - 1] = last + " " + piece;
    } else {
      chunks.push(piece);
    }
  }
  return chunks;
}

export function pickVoice(voices: SpeechSynthesisVoice[], locale: string, langName?: string) {
  const base = locale.split("-")[0];
  const exact = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === locale.toLowerCase());
  const loose = voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(base.toLowerCase()));
  const byName = langName
    ? voices.filter((v) => v.name.toLowerCase().includes(langName.toLowerCase()))
    : [];
  const pool = [...exact, ...loose, ...byName];
  if (!pool.length) return null;
  // prefer local, then "google"/"natural"/default voices
  return (
    pool.find((v) => v.localService && /google|natural|enhanced/i.test(v.name)) ??
    pool.find((v) => v.localService) ??
    pool.find((v) => /google|natural|enhanced/i.test(v.name)) ??
    pool[0]
  );
}

interface SpeakOptions {
  locale: string;
  /** Human language name used as a last-resort voice match, e.g. "Tamil" */
  langName?: string;
  rate?: number;
}

export function useTextToSpeech() {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentChunk, setCurrentChunk] = useState(0);
  const [totalChunks, setTotalChunks] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const chunksRef = useRef<string[]>([]);
  const idxRef = useRef(0);
  const cancelledRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    // Some browsers populate voices lazily
    const t = window.setTimeout(load, 500);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.clearTimeout(t);
    };
  }, [supported]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelledRef.current = true;
      if (supported) window.speechSynthesis.cancel();
    };
  }, [supported]);

  const hasVoiceFor = useCallback(
    (locale: string, langName?: string) => !!pickVoice(voices, locale, langName),
    [voices],
  );

  const stop = useCallback(() => {
    if (!supported) return;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    chunksRef.current = [];
    idxRef.current = 0;
    setIsSpeaking(false);
    setIsPaused(false);
    setCurrentChunk(0);
    setTotalChunks(0);
  }, [supported]);

  const speakFrom = useCallback(
    (i: number, opts: SpeakOptions, voice: SpeechSynthesisVoice | null) => {
      if (cancelledRef.current || !mountedRef.current) return;
      const chunk = chunksRef.current[i];
      if (chunk === undefined) {
        setIsSpeaking(false);
        setIsPaused(false);
        setCurrentChunk(0);
        return;
      }
      setCurrentChunk(i + 1);
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = opts.locale;
      if (voice) u.voice = voice;
      u.rate = opts.rate ?? 0.95;
      u.pitch = 1;
      u.volume = 1;
      u.onend = () => {
        if (cancelledRef.current || !mountedRef.current) return;
        idxRef.current = i + 1;
        // small gap keeps Chrome's queue alive between chunks
        window.setTimeout(() => speakFrom(i + 1, opts, voice), 60);
      };
      u.onerror = (e) => {
        if (cancelledRef.current || !mountedRef.current) return;
        if (e.error === "interrupted" || e.error === "canceled") return;
        idxRef.current = i + 1;
        window.setTimeout(() => speakFrom(i + 1, opts, voice), 60);
      };
      window.speechSynthesis.speak(u);
    },
    [],
  );

  const speak = useCallback(
    (text: string, opts: SpeakOptions) => {
      setError(null);
      if (!supported) {
        setError("Voice playback is not supported in this browser.");
        return;
      }
      const voice = pickVoice(window.speechSynthesis.getVoices(), opts.locale, opts.langName);
      if (!voice) {
        const name = opts.langName ?? opts.locale;
        setError(
          `${name} voice is not available on this device/browser. Please enable a ${name} (${opts.locale}) voice or use the server-side ${name} TTS fallback.`,
        );
        return;
      }
      window.speechSynthesis.cancel();
      cancelledRef.current = false;
      chunksRef.current = chunkText(text);
      idxRef.current = 0;
      setTotalChunks(chunksRef.current.length);
      setIsSpeaking(true);
      setIsPaused(false);
      // Chrome needs a tick after cancel() before speak()
      window.setTimeout(() => speakFrom(0, opts, voice), 80);
    },
    [supported, speakFrom],
  );

  const pause = useCallback(() => {
    if (!supported || !isSpeaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [supported, isSpeaking]);

  const resume = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [supported]);

  return {
    supported, voices, isSpeaking, isPaused, currentChunk, totalChunks, error,
    speak, pause, resume, stop, hasVoiceFor, setError,
  };
}
