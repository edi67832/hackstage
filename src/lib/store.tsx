"use client";

// One shared state for the demo flow, kept in sessionStorage so a refresh
// mid-pitch doesn't lose anything. Starts as a Client account by default;
// completing verification unlocks the Artist / Business Studio.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  AccountRole,
  Brief,
  Campaign,
  MatchResult,
  Offer,
  ScoutApplication,
  ScoutApplicationStatus,
  TicketOrder,
  VerifiedArtistProfile,
} from "./types";

export type Answer = "accepted" | "declined" | "suggested";

type State = {
  /** Everyone starts as a client. Completing /verify unlocks "artist". */
  accountRole: AccountRole;
  verifiedProfile: VerifiedArtistProfile | null;
  tickets: TicketOrder[];
  /** Keyed by eventId */
  scoutApplications: Record<string, ScoutApplication>;
  /** Keyed by eventId -> list of extra accepted opening act names/ids */
  acceptedOpeningActs: Record<string, { id: string; name: string; specialization: string }[]>;
  // Existing Brief -> Casting -> Campaign -> Offer business state:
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
  accountRole: "client",
  verifiedProfile: null,
  tickets: [],
  scoutApplications: {},
  acceptedOpeningActs: {},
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

const KEY = "creatormatch:v3";

type Store = State & {
  ready: boolean;
  update: (patch: Partial<State>) => void;
  reset: () => void;
  buyTickets: (eventId: string, quantity: number, priceEur: number) => TicketOrder;
  completeVerification: (profile: VerifiedArtistProfile) => void;
  logoutArtist: () => void;
  setAccountRole: (role: AccountRole) => void;
  saveScoutApplication: (app: ScoutApplication) => void;
  respondToScoutOffer: (eventId: string, status: ScoutApplicationStatus, counterNote?: string) => void;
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
  const reset = useCallback(() => setState((s) => ({ ...s, ...CLEAR_RESULTS, brief: null, briefText: "" })), []);

  const buyTickets = useCallback((eventId: string, quantity: number, priceEur: number) => {
    const order: TicketOrder = {
      id: `TKT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      eventId,
      quantity,
      totalEur: quantity * priceEur,
      purchasedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    };
    setState((s) => ({ ...s, tickets: [order, ...s.tickets] }));
    return order;
  }, []);

  const completeVerification = useCallback((profile: VerifiedArtistProfile) => {
    setState((s) => ({
      ...s,
      verifiedProfile: profile,
      accountRole: "artist",
    }));
  }, []);

  const logoutArtist = useCallback(() => {
    setState((s) => ({
      ...s,
      accountRole: "client",
      verifiedProfile: null,
      scoutApplications: {},
      acceptedOpeningActs: {},
    }));
  }, []);

  const setAccountRole = useCallback((role: AccountRole) => {
    setState((s) => ({ ...s, accountRole: role }));
  }, []);

  const saveScoutApplication = useCallback((app: ScoutApplication) => {
    setState((s) => ({
      ...s,
      scoutApplications: { ...s.scoutApplications, [app.eventId]: app },
    }));
  }, []);

  const respondToScoutOffer = useCallback((eventId: string, status: ScoutApplicationStatus, counterNote?: string) => {
    setState((s) => {
      const existing = s.scoutApplications[eventId];
      if (!existing) return s;
      const updatedApp: ScoutApplication = {
        ...existing,
        status,
        counterNote: status === "suggested" ? counterNote?.trim() : undefined,
      };
      const nextActs = { ...s.acceptedOpeningActs };
      if (status === "accepted" && s.verifiedProfile) {
        const current = nextActs[eventId] ?? [];
        if (!current.some((a) => a.id === s.verifiedProfile!.id)) {
          nextActs[eventId] = [
            ...current,
            {
              id: s.verifiedProfile.id,
              name: s.verifiedProfile.name,
              specialization: s.verifiedProfile.specialization,
            },
          ];
        }
      } else if (s.verifiedProfile && nextActs[eventId]) {
        nextActs[eventId] = nextActs[eventId].filter((a) => a.id !== s.verifiedProfile!.id);
      }
      return {
        ...s,
        scoutApplications: { ...s.scoutApplications, [eventId]: updatedApp },
        acceptedOpeningActs: nextActs,
      };
    });
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      ready,
      update,
      reset,
      buyTickets,
      completeVerification,
      logoutArtist,
      setAccountRole,
      saveScoutApplication,
      respondToScoutOffer,
    }),
    [
      state,
      ready,
      update,
      reset,
      buyTickets,
      completeVerification,
      logoutArtist,
      setAccountRole,
      saveScoutApplication,
      respondToScoutOffer,
    ],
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
