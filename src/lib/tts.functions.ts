import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  text: z.string().trim().min(1).max(6000),
  locale: z.string().trim().min(2).max(16),
});

/** Split text into provider-safe chunks without losing or reordering characters. */
function splitForProvider(text: string, max = 900): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return [clean];
  const sentences = clean
    .split(/(?<=[.!?;:।॥])\s+/g)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (s.length > max) {
      if (cur) { out.push(cur); cur = ""; }
      let rest = s;
      while (rest.length > max) {
        let cut = rest.lastIndexOf(" ", max);
        if (cut < max * 0.5) cut = max;
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) cur = rest;
      continue;
    }
    if ((cur + " " + s).trim().length > max) { out.push(cur); cur = s; }
    else cur = cur ? cur + " " + s : s;
  }
  if (cur) out.push(cur);
  return out;
}

const LANG_NAME: Record<string, string> = {
  ta: "Tamil", hi: "Hindi", en: "English", es: "Spanish", fr: "French",
};

// Small in-memory cache of generated audio (per worker instance), keyed by a
// hash of locale + text. No patient text is stored, only the digest.
const cache = new Map<string, string[]>();

async function digest(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/** Server-side neural TTS fallback used when the browser has no voice for a locale. */
export const synthesizeSpeech = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }): Promise<{ audio: string[]; mimeType: string }> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("Speech service is not configured");

    const key = await digest(`${data.locale}|${data.text}`);
    const cached = cache.get(key);
    if (cached) return { audio: cached, mimeType: "audio/mpeg" };

    const base = data.locale.split("-")[0];
    const language = LANG_NAME[base] ?? data.locale;
    const parts = splitForProvider(data.text);
    const audio: string[] = [];

    for (const part of parts) {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini-tts",
          input: part,
          voice: "alloy",
          response_format: "mp3",
          instructions: `Read the text aloud in ${language} (${data.locale}) with clear, calm, natural pronunciation, as a caring health advisor. Do not translate or add anything.`,
        }),
      });

      if (!res.ok) {
        console.error("TTS provider error", res.status, res.statusText);
        throw new Error("Speech service unavailable");
      }
      audio.push(toBase64(await res.arrayBuffer()));
    }

    if (cache.size > 50) cache.clear();
    cache.set(key, audio);
    return { audio, mimeType: "audio/mpeg" };
  });
