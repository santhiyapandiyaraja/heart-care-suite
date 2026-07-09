import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Mode = "light" | "dark";
export type AccentKey = "blue" | "teal" | "violet" | "rose" | "emerald";

export const ACCENTS: Record<AccentKey, { label: string; primary: string; glow: string; hero: string; ring: string }> = {
  blue:    { label: "Clinical Blue",  primary: "oklch(0.55 0.16 245)", glow: "oklch(0.68 0.14 240)", hero: "linear-gradient(135deg, oklch(0.55 0.16 245) 0%, oklch(0.5 0.18 260) 100%)", ring: "oklch(0.55 0.16 245)" },
  teal:    { label: "Surgical Teal",  primary: "oklch(0.58 0.13 195)", glow: "oklch(0.7 0.11 190)",  hero: "linear-gradient(135deg, oklch(0.58 0.13 195) 0%, oklch(0.5 0.14 210) 100%)", ring: "oklch(0.58 0.13 195)" },
  violet:  { label: "Cardio Violet",  primary: "oklch(0.55 0.18 285)", glow: "oklch(0.68 0.15 285)", hero: "linear-gradient(135deg, oklch(0.55 0.18 285) 0%, oklch(0.5 0.2 300) 100%)",  ring: "oklch(0.55 0.18 285)" },
  rose:    { label: "Vital Rose",     primary: "oklch(0.6 0.19 15)",   glow: "oklch(0.7 0.16 15)",   hero: "linear-gradient(135deg, oklch(0.6 0.19 15) 0%, oklch(0.55 0.2 25) 100%)",    ring: "oklch(0.6 0.19 15)" },
  emerald: { label: "Wellness Green", primary: "oklch(0.58 0.14 155)", glow: "oklch(0.7 0.12 155)",  hero: "linear-gradient(135deg, oklch(0.58 0.14 155) 0%, oklch(0.5 0.15 170) 100%)", ring: "oklch(0.58 0.14 155)" },
};

interface ThemeState {
  mode: Mode;
  accent: AccentKey;
  setMode: (m: Mode) => void;
  toggleMode: () => void;
  setAccent: (a: AccentKey) => void;
}

const Ctx = createContext<ThemeState | undefined>(undefined);

function applyTheme(mode: Mode, accent: AccentKey) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
  const a = ACCENTS[accent];
  const root = document.documentElement.style;
  root.setProperty("--primary", a.primary);
  root.setProperty("--primary-glow", a.glow);
  root.setProperty("--ring", a.ring);
  root.setProperty("--sidebar-primary", a.primary);
  root.setProperty("--sidebar-ring", a.ring);
  root.setProperty("--gradient-primary", `linear-gradient(135deg, ${a.primary}, ${a.glow})`);
  root.setProperty("--gradient-hero", a.hero);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>("light");
  const [accent, setAccentState] = useState<AccentKey>("blue");

  useEffect(() => {
    const m = (localStorage.getItem("hc-mode") as Mode) || "light";
    const a = (localStorage.getItem("hc-accent") as AccentKey) || "blue";
    setModeState(m);
    setAccentState(a);
    applyTheme(m, a);
  }, []);

  const setMode = (m: Mode) => { setModeState(m); localStorage.setItem("hc-mode", m); applyTheme(m, accent); };
  const setAccent = (a: AccentKey) => { setAccentState(a); localStorage.setItem("hc-accent", a); applyTheme(mode, a); };
  const toggleMode = () => setMode(mode === "dark" ? "light" : "dark");

  return <Ctx.Provider value={{ mode, accent, setMode, toggleMode, setAccent }}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTheme must be inside ThemeProvider");
  return c;
}
