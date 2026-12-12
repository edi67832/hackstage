"use client";

// One shared state for the demo flow, kept in sessionStorage so a refresh
// mid-pitch doesn't lose anything. No login, no database.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANG, type Lang } from "./i18n";
import type { Brief, Campaign, MatchResult, Offer } from "./types";

export type Answer = "accepted" | "declined" | "suggested";

type State = {
  briefText: string;
  brief: Brief | null;
  matches: MatchResult | null;
  picked: string[];
  offers: Record<string, Offer>;
  answers: Record<string, Answer>;
  /** What a creator wrote when they suggested a change. */
  notes: Record<string, string>;
  campaign: Campaign | null;
};

const EMPTY: State = {
  briefText: "",
  brief: null,
  matches: null,
  picked: [],
  offers: {},
  answers: {},
  notes: {},
  campaign: null,
};

/** Everything that depends on the brief. Spread this in whenever the brief changes. */
export const CLEAR_RESULTS = {
  matches: null,
  picked: [],
  offers: {},
  answers: {},
  notes: {},
  campaign: null,
} satisfies Partial<State>;

const KEY = "creatormatch:v2";
const LANG_KEY = "creatormatch:lang";

type Store = State & {
  ready: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  update: (patch: Partial<State>) => void;
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved state once on load
      if (saved) setState({ ...EMPTY, ...JSON.parse(saved) });
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "en" || savedLang === "ro") setLangState(savedLang);
    } catch {
      // Private mode or bad data: start fresh.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the demo still works in memory.
    }
  }, [state, ready]);

  useEffect(() => {
    document.documentElement.lang = lang;
    if (!ready) return;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Storage blocked: language still works in memory.
    }
  }, [lang, ready]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const update = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);
  const reset = useCallback(() => setState(EMPTY), []);

  const value = useMemo(
    () => ({ ...state, ready, lang, setLang, update, reset }),
    [state, ready, lang, setLang, update, reset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}

export async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong. Try again.");
  return json as T;
}
