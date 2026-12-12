"use client";

// Shared client state synchronized with Supabase via Next.js API routes:
// - Tickets, artist verification, scout applications, and confirmed opening acts
//   are loaded from and saved to Supabase.
// - The business draft in progress (brief, casting, picks, plan) is also kept in
//   sessionStorage so a refresh mid-pitch doesn't lose unsent work.
// - The language is remembered on the device (localStorage), whoever is signed in.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SEED_ANNOUNCEMENTS } from "@/data/announcements";
import { DEFAULT_LANG, type Lang } from "./i18n";
import { useSession } from "./session";
import type {
  AnnouncementResponse,
  Brief,
  Campaign,
  CartItem,
  MatchResult,
  OpenerNominee,
  PublicAnnouncement,
  ScoutApplication,
  ScoutApplicationStatus,
  SlotSponsorship,
  TicketOrder,
  VerifiedArtistProfile,
} from "./types";

export const DEV_PROFILE: VerifiedArtistProfile = {
  id: "dev-regelestn",
  name: "Regele STN",
  handle: "@regelestn",
  specialization: "Developer · Full Creator & Scout Access",
  setup: "Solo",
  city: "Bucharest",
  spotifyUrl: "https://open.spotify.com/artist/regelestn",
  spotifyListeners: 125000,
  localBuzz: "CreatorMatch Developer Account — full access across Creator & Business views",
  demoTitle: "Dev Session (Live)",
  vibe: ["authentic", "energetic", "bold"],
  interests: ["music", "pop", "festivals"],
  fee: 500,
  bio: "Developer account with full access to Creator and Business workflows.",
  verifiedAt: "Developer Account",
};

type State = {
  /** Set by /verify. Stored in Supabase for creator accounts. */
  verifiedProfile: VerifiedArtistProfile | null;
  cart: CartItem[];
  tickets: TicketOrder[];
  /** Live total tickets sold per eventId across all users (from Supabase). */
  eventTicketCounts: Record<string, number>;
  /** Keyed by eventId */
  scoutApplications: Record<string, ScoutApplication>;
  /** Keyed by eventId -> list of extra accepted opening act names/ids (from Supabase) */
  acceptedOpeningActs: Record<string, { id: string; name: string; specialization: string }[]>;
  /** Keyed by eventId -> brand sponsoring the concert's opening act slot (from Supabase) */
  sponsorships: Record<string, SlotSponsorship>;
  /** Keyed by eventId -> emerging opener nominees with live fan vote counts (from Supabase) */
  nomineesByEvent: Record<string, OpenerNominee[]>;
  totalVotes: number;
  totalTickets: number;
  /** Keyed by eventId -> nomineeId voted for in this browser session */
  myVotes: Record<string, string>;
  /** Public business announcements (shared across Business & Creator views). */
  publicAnnouncements: PublicAnnouncement[];
  // The business draft: Brief -> Casting -> Campaign.
  briefText: string;
  brief: Brief | null;
  matches: MatchResult | null;
  picked: string[];
  campaign: Campaign | null;
  /** The language the AI wrote them in. Null for our built-in text, which is translated on screen. */
  matchesLang: Lang | null;
  campaignLang: Lang | null;
};

const EMPTY: State = {
  verifiedProfile: null,
  cart: [],
  tickets: [],
  eventTicketCounts: {},
  scoutApplications: {},
  acceptedOpeningActs: {},
  sponsorships: {},
  nomineesByEvent: {},
  totalVotes: 0,
  totalTickets: 0,
  myVotes: {},
  publicAnnouncements: SEED_ANNOUNCEMENTS,
  briefText: "",
  brief: null,
  matches: null,
  picked: [],
  campaign: null,
  matchesLang: null,
  campaignLang: null,
};

/** Everything that depends on the brief. Spread this in whenever the brief changes. */
export const CLEAR_RESULTS = {
  matches: null,
  picked: [],
  campaign: null,
  matchesLang: null,
  campaignLang: null,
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
  buyTickets: (eventId: string, quantity: number, priceEur: number) => Promise<TicketOrder>;
  completeVerification: (profile: VerifiedArtistProfile) => Promise<VerifiedArtistProfile>;
  saveScoutApplication: (app: ScoutApplication) => Promise<ScoutApplication>;
  respondToScoutOffer: (eventId: string, status: ScoutApplicationStatus, counterNote?: string) => Promise<void>;
  sponsorSlot: (input: {
    eventId: string;
    brandName: string;
    product: string;
    amountEur: number;
    deliverable: string;
    perkCode: string;
  }) => Promise<SlotSponsorship>;
  cancelSponsorship: (eventId: string) => Promise<void>;
  voteOpener: (eventId: string, ticketId: string, nomineeId: string) => Promise<void>;
  refreshLive: () => Promise<void>;
  publishAnnouncement: (brief: Brief, description: string, postedBy: string) => PublicAnnouncement;
  sendPrivateInvite: (announcementId: string, creatorId: string, message: string) => void;
  respondToAnnouncement: (announcementId: string, response: Omit<AnnouncementResponse, "sentAt">) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const [state, setState] = useState<State>(EMPTY);
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  const [ready, setReady] = useState(false);

  // Restore draft brief & guest tickets from sessionStorage + language from localStorage
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved draft once on load
        setState((s) => ({
          ...s,
          briefText: typeof parsed.briefText === "string" ? parsed.briefText : "",
          brief: parsed.brief ?? null,
          matches: parsed.matches ?? null,
          picked: Array.isArray(parsed.picked) ? parsed.picked : [],
          campaign: parsed.campaign ?? null,
          matchesLang: parsed.matchesLang ?? null,
          campaignLang: parsed.campaignLang ?? null,
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
          myVotes: parsed.myVotes && typeof parsed.myVotes === "object" ? parsed.myVotes : {},
        }));
      }
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "en" || savedLang === "ro") setLangState(savedLang);
    } catch {
      // Private mode or bad data: start fresh.
    }
    setReady(true);
  }, []);

  const refreshLive = useCallback(async () => {
    try {
      const [ticketRes, sponsorRes, votesRes] = await Promise.all([
        fetch("/api/tickets", { cache: "no-store" }),
        fetch("/api/sponsorships", { cache: "no-store" }),
        fetch("/api/votes", { cache: "no-store" }),
      ]);
      const ticketData = ticketRes.ok ? await ticketRes.json() : null;
      const sponsorData = sponsorRes.ok ? await sponsorRes.json() : null;
      const votesData = votesRes.ok ? await votesRes.json() : null;

      const sponsorships: Record<string, SlotSponsorship> = {};
      for (const sp of (sponsorData?.sponsorships ?? []) as SlotSponsorship[]) {
        sponsorships[sp.eventId] = sp;
      }

      setState((s) => ({
        ...s,
        eventTicketCounts: ticketData?.counts ?? s.eventTicketCounts,
        acceptedOpeningActs: ticketData?.acceptedOpeningActs ?? s.acceptedOpeningActs,
        tickets: user && ticketData ? (ticketData.tickets ?? []) : s.tickets,
        sponsorships: sponsorData ? sponsorships : s.sponsorships,
        nomineesByEvent: votesData?.nomineesByEvent ?? s.nomineesByEvent,
        totalVotes: typeof votesData?.totalVotes === "number" ? votesData.totalVotes : s.totalVotes,
        totalTickets: typeof votesData?.totalTickets === "number" ? votesData.totalTickets : s.totalTickets,
      }));
    } catch {
      // Ignore transient network errors
    }
  }, [user]);

  // Hydrate live DB state whenever the signed-in user changes
  useEffect(() => {
    if (user === undefined) return;
    let active = true;

    async function hydrate() {
      await refreshLive();

      if (!user) {
        if (active) setState((s) => ({ ...s, verifiedProfile: null, scoutApplications: {} }));
        return;
      }

      if (user.role === "creator") {
        try {
          const [vRes, rRes] = await Promise.all([
            fetch("/api/verify", { cache: "no-store" }),
            fetch("/api/studio/requests", { cache: "no-store" }),
          ]);
          const verifiedProfile = vRes.ok ? (await vRes.json()).profile ?? null : null;
          const requestsList: ScoutApplication[] = rRes.ok ? (await rRes.json()).requests ?? [] : [];
          const scoutApplications: Record<string, ScoutApplication> = {};
          for (const req of requestsList) scoutApplications[req.eventId] = req;
          if (active) {
            setState((s) => ({ ...s, verifiedProfile, scoutApplications }));
          }
        } catch {
          // Ignore transient network errors
        }
      } else if (active) {
        setState((s) => ({ ...s, verifiedProfile: null, scoutApplications: {} }));
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [user, refreshLive]);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(
        KEY,
        JSON.stringify({
          briefText: state.briefText,
          brief: state.brief,
          matches: state.matches,
          picked: state.picked,
          campaign: state.campaign,
          matchesLang: state.matchesLang,
          campaignLang: state.campaignLang,
          tickets: state.tickets,
          myVotes: state.myVotes,
        }),
      );
    } catch {
      // Storage full or blocked: still works in memory.
    }
  }, [state.briefText, state.brief, state.matches, state.picked, state.campaign, state.matchesLang, state.campaignLang, state.tickets, state.myVotes, ready]);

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
        eventTicketCounts: s.eventTicketCounts,
        acceptedOpeningActs: s.acceptedOpeningActs,
        sponsorships: s.sponsorships,
        nomineesByEvent: s.nomineesByEvent,
        totalVotes: s.totalVotes,
        totalTickets: s.totalTickets,
        publicAnnouncements: s.publicAnnouncements,
        tickets: keepTickets ? s.tickets : [],
        cart: keepTickets ? s.cart : [],
        myVotes: keepTickets ? s.myVotes : {},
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

  const buyTickets = useCallback(async (eventId: string, quantity: number, _priceEur: number) => {
    void _priceEur;
    const { ticket } = await post<{ ticket: TicketOrder }>("/api/tickets", { eventId, quantity });
    setState((s) => ({
      ...s,
      tickets: [ticket, ...s.tickets],
      totalTickets: s.totalTickets + ticket.quantity,
      eventTicketCounts: {
        ...s.eventTicketCounts,
        [eventId]: (s.eventTicketCounts[eventId] ?? 0) + ticket.quantity,
      },
    }));
    return ticket;
  }, []);

  const completeVerification = useCallback(async (profile: VerifiedArtistProfile) => {
    const { profile: saved } = await post<{ profile: VerifiedArtistProfile }>("/api/verify", profile);
    setState((s) => ({ ...s, verifiedProfile: saved }));
    return saved;
  }, []);

  const saveScoutApplication = useCallback(async (app: ScoutApplication) => {
    const { request: saved } = await post<{ request: ScoutApplication }>("/api/studio/requests", app);
    setState((s) => ({
      ...s,
      scoutApplications: { ...s.scoutApplications, [saved.eventId]: saved },
    }));
    return saved;
  }, []);

  const respondToScoutOffer = useCallback(
    async (eventId: string, status: ScoutApplicationStatus, counterNote?: string) => {
      const res = await fetch("/api/studio/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, status, counterNote }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not update request.");
      const updatedApp = json.request as ScoutApplication;

      setState((s) => {
        const nextActs = { ...s.acceptedOpeningActs };
        if (status === "accepted" && s.verifiedProfile) {
          const current = nextActs[eventId] ?? [];
          if (!current.some((a) => a.name === s.verifiedProfile!.name)) {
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
          nextActs[eventId] = nextActs[eventId].filter((a) => a.name !== s.verifiedProfile!.name);
        }
        return {
          ...s,
          scoutApplications: { ...s.scoutApplications, [eventId]: updatedApp },
          acceptedOpeningActs: nextActs,
        };
      });
    },
    [],
  );

  const sponsorSlot = useCallback(
    async (input: {
      eventId: string;
      brandName: string;
      product: string;
      amountEur: number;
      deliverable: string;
      perkCode: string;
    }) => {
      const { sponsorship } = await post<{ sponsorship: SlotSponsorship }>("/api/sponsorships", input);
      setState((s) => ({
        ...s,
        sponsorships: { ...s.sponsorships, [sponsorship.eventId]: sponsorship },
      }));
      return sponsorship;
    },
    [],
  );

  const cancelSponsorship = useCallback(async (eventId: string) => {
    const res = await fetch("/api/sponsorships", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "Could not cancel sponsorship.");
    setState((s) => {
      const next = { ...s.sponsorships };
      delete next[eventId];
      return { ...s, sponsorships: next };
    });
  }, []);

  const voteOpener = useCallback(async (eventId: string, ticketId: string, nomineeId: string) => {
    const data = await post<{
      nomineesByEvent: Record<string, OpenerNominee[]>;
      totalVotes: number;
      totalTickets: number;
      votedNomineeId: string;
    }>("/api/votes", { eventId, ticketId, nomineeId });
    setState((s) => ({
      ...s,
      nomineesByEvent: data.nomineesByEvent,
      totalVotes: data.totalVotes,
      totalTickets: data.totalTickets,
      myVotes: { ...s.myVotes, [eventId]: data.votedNomineeId },
    }));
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
      sponsorSlot,
      cancelSponsorship,
      voteOpener,
      refreshLive,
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
      sponsorSlot,
      cancelSponsorship,
      voteOpener,
      refreshLive,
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
