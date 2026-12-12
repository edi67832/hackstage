"use client";

// Kept in sessionStorage so a refresh mid-pitch doesn't lose anything:
// - the business's draft in progress (brief, casting, picks, plan),
// - the stage side: tickets, the artist verification and pitches to scouts.
// Accounts, sent campaigns and offers live on the server (see lib/session.tsx).
// The language is remembered on the device (localStorage), whoever is signed in.
// Logging in or out clears what belongs to an account, so two accounts in one tab never share it.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SEED_ANNOUNCEMENTS } from "@/data/announcements";
import { DEFAULT_LANG, type Lang } from "./i18n";
import type {
  AnnouncementResponse,
  Brief,
  Campaign,
  CartItem,
  MatchResult,
  PublicAnnouncement,
  ScoutApplication,
  ScoutApplicationStatus,
  TicketOrder,
  VerifiedArtistProfile,
} from "./types";

export const DEV_PROFILE: VerifiedArtistProfile = {
  id: "dev-regelestn",
  name: "Regele STN",
  handle: "@regelestn",
  specialization: "Developer · Full Artist & Scout Access",
  setup: "Solo",
  city: "Bucharest",
  spotifyUrl: "https://open.spotify.com/artist/regelestn",
  spotifyListeners: 125000,
  localBuzz: "CreatorMatch Developer Account — full access across Artist, Business & Client views",
  demoTitle: "Dev Session (Live)",
  vibe: ["authentic", "energetic", "bold"],
  interests: ["music", "pop", "festivals"],
  fee: 500,
  bio: "Developer account with full access to Events, Artist Studio, and Business Campaigns.",
  verifiedAt: "Developer Account",
};

type State = {
  /** Set by /verify. Only signed-in users can verify, and it unlocks the Artist Studio. */
  verifiedProfile: VerifiedArtistProfile | null;
  cart: CartItem[];
  tickets: TicketOrder[];
  /** Keyed by eventId */
  scoutApplications: Record<string, ScoutApplication>;
  /** Keyed by eventId -> list of extra accepted opening act names/ids */
  acceptedOpeningActs: Record<string, { id: string; name: string; specialization: string }[]>;
  /** Public business announcements (shared across Business & Artist views). */
  publicAnnouncements: PublicAnnouncement[];
  // The business draft: Brief -> Casting -> Campaign.
  briefText: string;
  brief: Brief | null;
  matches: MatchResult | null;
  picked: string[];
  campaign: Campaign | null;
};

const EMPTY: State = {
  verifiedProfile: null,
  cart: [],
  tickets: [],
  scoutApplications: {},
  acceptedOpeningActs: {},
  publicAnnouncements: SEED_ANNOUNCEMENTS,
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

const KEY = "creatormatch:v4";
const LANG_KEY = "creatormatch:lang";

type Store = State & {
  ready: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  update: (patch: Partial<State>) => void;
  /** Clears the business draft only. */
  reset: () => void;
  /** Clears everything tied to an account. Cart and tickets from before logging in can stay. */
  clearAccount: (options?: { keepTickets?: boolean }) => void;
  addToCart: (eventId: string, quantity: number, priceEur: number) => void;
  removeFromCart: (eventId: string) => void;
  checkoutCart: () => TicketOrder[];
  buyTickets: (eventId: string, quantity: number, priceEur: number) => TicketOrder;
  completeVerification: (profile: VerifiedArtistProfile) => void;
  saveScoutApplication: (app: ScoutApplication) => void;
  respondToScoutOffer: (eventId: string, status: ScoutApplicationStatus, counterNote?: string) => void;
  publishAnnouncement: (brief: Brief, description: string, postedBy: string) => PublicAnnouncement;
  sendPrivateInvite: (announcementId: string, creatorId: string, message: string) => void;
  respondToAnnouncement: (announcementId: string, response: Omit<AnnouncementResponse, "sentAt">) => void;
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
  const reset = useCallback(() => setState((s) => ({ ...s, ...CLEAR_RESULTS, brief: null, briefText: "" })), []);

  const clearAccount = useCallback(
    ({ keepTickets = false }: { keepTickets?: boolean } = {}) =>
      setState((s) => ({
        ...EMPTY,
        publicAnnouncements: s.publicAnnouncements,
        tickets: keepTickets ? s.tickets : [],
        cart: keepTickets ? s.cart : [],
      })),
    [],
  );

  const addToCart = useCallback((eventId: string, quantity: number, priceEur: number) => {
    setState((s) => {
      const existing = s.cart.find((item) => item.eventId === eventId);
      const nextCart = existing
        ? s.cart.map((item) =>
            item.eventId === eventId ? { ...item, quantity: Math.min(10, item.quantity + quantity) } : item,
          )
        : [...s.cart, { eventId, quantity, priceEur }];
      return { ...s, cart: nextCart };
    });
  }, []);

  const removeFromCart = useCallback((eventId: string) => {
    setState((s) => ({ ...s, cart: s.cart.filter((item) => item.eventId !== eventId) }));
  }, []);

  const checkoutCart = useCallback(() => {
    let created: TicketOrder[] = [];
    setState((s) => {
      if (s.cart.length === 0) return s;
      const dateStr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      created = s.cart.map((item) => ({
        id: `TKT-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        eventId: item.eventId,
        quantity: item.quantity,
        totalEur: item.quantity * item.priceEur,
        purchasedAt: dateStr,
      }));
      return { ...s, cart: [], tickets: [...created, ...s.tickets] };
    });
    return created;
  }, []);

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
    setState((s) => ({ ...s, verifiedProfile: profile }));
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

  const publishAnnouncement = useCallback((brief: Brief, description: string, postedBy: string) => {
    const ann: PublicAnnouncement = {
      id: `ann-${Math.random().toString(36).slice(2, 8)}`,
      brief,
      description: description.trim() || brief.summary,
      postedBy,
      postedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      privateInvites: [],
      artistResponses: [],
    };
    setState((s) => ({
      ...s,
      publicAnnouncements: [ann, ...s.publicAnnouncements],
    }));
    return ann;
  }, []);

  const sendPrivateInvite = useCallback((announcementId: string, creatorId: string, message: string) => {
    const sentAt = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    setState((s) => ({
      ...s,
      publicAnnouncements: s.publicAnnouncements.map((ann) => {
        if (ann.id !== announcementId) return ann;
        const others = ann.privateInvites.filter((i) => i.creatorId !== creatorId);
        return {
          ...ann,
          privateInvites: [...others, { creatorId, message: message.trim(), sentAt }],
        };
      }),
    }));
  }, []);

  const respondToAnnouncement = useCallback(
    (announcementId: string, response: Omit<AnnouncementResponse, "sentAt">) => {
      const sentAt = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      setState((s) => ({
        ...s,
        publicAnnouncements: s.publicAnnouncements.map((ann) => {
          if (ann.id !== announcementId) return ann;
          const others = ann.artistResponses.filter((r) => r.artistId !== response.artistId);
          return {
            ...ann,
            artistResponses: [{ ...response, sentAt }, ...others],
          };
        }),
      }));
    },
    [],
  );

  const value = useMemo(
    () => ({
      ...state,
      ready,
      lang,
      setLang,
      update,
      reset,
      clearAccount,
      addToCart,
      removeFromCart,
      checkoutCart,
      buyTickets,
      completeVerification,
      saveScoutApplication,
      respondToScoutOffer,
      publishAnnouncement,
      sendPrivateInvite,
      respondToAnnouncement,
    }),
    [
      state,
      ready,
      lang,
      setLang,
      update,
      reset,
      clearAccount,
      addToCart,
      removeFromCart,
      checkoutCart,
      buyTickets,
      completeVerification,
      saveScoutApplication,
      respondToScoutOffer,
      publishAnnouncement,
      sendPrivateInvite,
      respondToAnnouncement,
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
