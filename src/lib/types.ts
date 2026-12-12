// Shared shapes for the whole app. Frontend and API both import from here.
import type { Interest, Platform, Vibe } from "./vocab";

export type Creator = {
  id: string;
  name: string;
  handle: string;
  /** What they make, in a few words: "DJ and producer". */
  niche: string;
  city: string;
  country: string;
  platforms: Platform[];
  followers: number;
  /** Share of followers who react to a typical post, in percent. */
  engagement: number;
  /** Most of their audience falls in this age range. */
  audienceAge: [number, number];
  /** What their audience is into. */
  audienceInterests: Interest[];
  /** What their content is about. */
  tags: Interest[];
  vibe: Vibe[];
  /** Their usual fee in EUR for one TikTok or Reel plus two stories. */
  fee: number;
  bio: string;
  /** Optional portrait in /public/creators. Falls back to initials. */
  photo?: string;
};

export type Brief = {
  brand: string;
  product: string;
  /** One sentence the AI writes back to show it understood. */
  summary: string;
  budget: number;
  audienceAge: [number, number];
  country: string | null;
  platforms: Platform[];
  interests: Interest[];
  vibe: Vibe[];
  creatorsWanted: number;
};

export type ScoreParts = {
  audience: number; // 0..1
  content: number;
  engagement: number;
  budget: number;
  brand: number;
};

export type Match = {
  creator: Creator;
  /** 0..100, computed in code only. The AI never changes it. */
  fit: number;
  parts: ScoreParts;
  /** One short line, e.g. "Huge audience, wrong crowd". */
  headline: string;
  reasons: string[];
};

export type MatchResult = {
  lineup: Match[];
  /** Creators who passed the hard filters but scored too low. */
  cut: Match[];
};

export type Offer = {
  creatorId: string;
  fee: number;
  /** Fair-pay check against the creator's own fee. */
  fairness: "fair" | "below" | "above";
  /** The brief, written for this creator's style. */
  pitch: string;
  ideas: string[];
  deliverables: string[];
  postBy: string;
};

export type CampaignPiece = {
  creatorId: string;
  idea: string;
  format: string;
  date: string;
};

export type Campaign = {
  title: string;
  concept: string;
  pieces: CampaignPiece[];
  spent: number;
};

export type AccountRole = "client" | "artist";

export type ArtistReview = {
  id: string;
  author: string;
  role: string;
  rating: number;
  text: string;
  date: string;
};

export type ArtistMeta = {
  verified: boolean;
  /** e.g. "Guitar & vocals", "DJ & live synth", "4-piece indie band" */
  specialization: string;
  /** e.g. "Solo", "Duo", "4-piece crew" */
  setup: string;
  rating: number;
  reviewCount: number;
  spotifyListeners?: number;
  /** Local proof / traction, e.g. "Regular at Expirat & University campus nights" */
  localBuzz: string;
  /** Named scout representing this artist's team, if they headline shows */
  scoutName?: string;
  scoutEmail?: string;
  scoutPhone?: string;
  reviews: ArtistReview[];
};

export type VerifiedArtistProfile = {
  id: string;
  name: string;
  handle: string;
  specialization: string;
  setup: string;
  city: string;
  spotifyUrl: string;
  spotifyListeners: number;
  localBuzz: string;
  demoTitle: string;
  vibe: Vibe[];
  interests: Interest[];
  fee: number;
  bio: string;
  verifiedAt: string;
};

export type ScoutSlot = {
  scoutName: string;
  scoutTeam: string;
  scoutEmail: string;
  scoutPhone: string;
  roleTitle: string;
  feeEur: number;
  setLength: string;
  requirements: string[];
  vibe: Vibe[];
  targetInterests: Interest[];
  interviewQuestion: string;
};

export type EventItem = {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  time: string;
  doorsOpen: string;
  venue: string;
  city: string;
  genre: string;
  priceEur: number;
  ticketsLeft: number;
  headlinerId: string;
  openingActIds: string[];
  backdrop: string;
  description: string;
  scoutSlot?: ScoutSlot;
};

export type TicketOrder = {
  id: string;
  eventId: string;
  quantity: number;
  totalEur: number;
  purchasedAt: string;
};

export type ScoutApplicationStatus = "requested" | "accepted" | "declined" | "suggested";

export type ScoutApplication = {
  eventId: string;
  /** First convincing pitch sent to the scout alongside your public verified profile */
  pitch: string;
  /** Public artist stats attached automatically (never private credentials) */
  attachedProfile: {
    name: string;
    handle: string;
    specialization: string;
    setup: string;
    city: string;
    spotifyListeners: number;
    localBuzz: string;
    demoTitle: string;
  };
  fitScore: number;
  scoutVerdict: string;
  scoutNotes: string[];
  offerFee: number;
  status: ScoutApplicationStatus;
  counterNote?: string;
  submittedAt: string;
};
