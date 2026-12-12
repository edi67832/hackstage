"use client";

// The business's draft in progress (brief, casting, picks, plan), kept in sessionStorage so a
// refresh mid-pitch doesn't lose anything. Sent campaigns and offers live on the server.
// The draft is cleared on log in and log out, so two accounts in one tab never share it.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Brief, Campaign, MatchResult } from "./types";

type State = {
  briefText: string;
  brief: Brief | null;
  matches: MatchResult | null;
  picked: string[];
  campaign: Campaign | null;
};

const EMPTY: State = {
  briefText: "",
  brief: null,
  matches: null,
  picked: [],
  campaign: null,
};

/** Everything that depends on the brief. Spread this in whenever the brief changes. */
export const CLEAR_RESULTS = {
  matches: null,
  picked: [],
  campaign: null,
} satisfies Partial<State>;

const KEY = "creatormatch:v3";

type Store = State & {
  ready: boolean;
  update: (patch: Partial<State>) => void;
  reset: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved state once on load
      if (saved) setState({ ...EMPTY, ...JSON.parse(saved) });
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

  const update = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);
  const reset = useCallback(() => setState(EMPTY), []);

  const value = useMemo(() => ({ ...state, ready, update, reset }), [state, ready, update, reset]);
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
