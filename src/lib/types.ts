// Shared shapes for the whole app. Frontend and API both import from here.
import type { Interest, Platform, Vibe } from "./vocab";

export type { Platform };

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

// ---------- Accounts ----------

export type Role = "creator" | "business";
export type DevView = "developer" | "creator" | "business";

/** The signed-in user, as the browser sees it. Never carries the password hash. */
export type SessionUser = {
  id: string;
  username: string;
  role: Role;
  /** Creator accounts only: the creator profile this account owns. */
  creatorId?: string;
  /** Creator accounts only: false until the profile form is filled in. */
  listed?: boolean;
  /** Developer account only (regele / stn): enables mode switching. */
  isDeveloper?: boolean;
  devView?: DevView;
};

export type OfferStatus = "pending" | "accepted" | "declined" | "suggested";

/** An offer a business sent to one creator, with the creator's answer. */
export type SentOffer = {
  id: string;
  campaignId: string;
  businessId: string;
  creatorId: string;
  brand: string;
  product: string;
  offer: Offer;
  status: OfferStatus;
  /** What the creator wrote when they suggested a change. */
  note: string;
  createdAt: string;
  answeredAt: string | null;
  seenByCreator: boolean;
  seenByBusiness: boolean;
  /** Filled in by the creator once the content is live. The fee counts as paid from then on. */
  post: Post | null;
  /** Fictional history seeded for the dashboards. */
  demo?: boolean;
};

export type Post = {
  platform: Platform;
  url: string;
  views: number;
  postedAt: string;
  viewsUpdatedAt: string;
};

/** A campaign a business sent out. */
export type SentCampaign = {
  id: string;
  businessId: string;
  brief: Brief;
  campaign: Campaign;
  creatorIds: string[];
  createdAt: string;
  /** What the business says this campaign brought in, in EUR. Counted in the month the campaign was sent. */
  revenue: number | null;
  demo?: boolean;
};

// ---------- Dashboards ----------

/** "2026-12" */
export type MonthKey = string;

export type BusinessMonth = { month: MonthKey; spent: number; revenue: number; views: number; creators: number };
export type CreatorMonth = { month: MonthKey; earned: number; views: number; offers: number; partners: number };

/** One partner's numbers in one month: offers by the month sent, money and views by the month posted. */
export type PartnerMonth = { offers: number; posted: number; money: number; views: number };

export type BusinessStats = {
  role: "business";
  months: BusinessMonth[];
  /** Everyone this business sent an offer to, with what happened each month. */
  creators: {
    id: string;
    name: string;
    niche: string;
    lastStatus: OfferStatus | "posted";
    byMonth: Record<MonthKey, PartnerMonth>;
  }[];
  /** Accepted but not posted yet: money promised, not paid. */
  committed: number;
  /** Campaigns with posts but no revenue entered yet. */
  missingRevenue: { id: string; title: string; product: string }[];
};

export type CreatorStats = {
  role: "creator";
  months: CreatorMonth[];
  /** Every business that sent this creator an offer. A partner is one the creator posted for. */
  partners: { businessId: string; brands: string[]; byMonth: Record<MonthKey, PartnerMonth> }[];
  /** Accepted but not posted yet. */
  toPost: { id: string; brand: string; product: string; fee: number; postBy: string }[];
  pending: number;
};

// ---------- Events, artists and the studio ----------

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
  /** Whether this venue's opening slot is brand-sponsored or fan-voted (never both). */
  slotMode: "sponsored" | "voting";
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

export type CartItem = {
  eventId: string;
  quantity: number;
  priceEur: number;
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

/** A brand sponsoring an emerging creator's opening act slot at a live concert. */
export type SlotSponsorship = {
  id: string;
  eventId: string;
  businessId: string;
  brandName: string;
  product: string;
  amountEur: number;
  deliverable: string;
  perkCode: string;
  createdAt: string;
};

/** An emerging creator competing for a concert's opening act slot (fan votes advise the organizer/scout). */
export type OpenerNominee = {
  id: string;
  eventId: string;
  name: string;
  handle: string;
  specialization: string;
  city: string;
  votes: number;
  fromStudio?: boolean;
};

export type PrivateInvite = {
  creatorId: string;
  message: string;
  sentAt: string;
};

export type AnnouncementResponse = {
  artistId: string;
  artistName: string;
  artistHandle: string;
  message: string;
  proposedFee: number;
  sentAt: string;
};

export type PublicAnnouncement = {
  id: string;
  brief: Brief;
  description: string;
  postedBy: string;
  postedAt: string;
  privateInvites: PrivateInvite[];
  artistResponses: AnnouncementResponse[];
};

export type VerificationRequestStatus = "pending" | "approved" | "rejected";

export type BotCheckItem = {
  label: string;
  passed: boolean;
  detail: string;
};

export type LinkTreeItem = {
  label: string;
  url: string;
  platform: string;
};

export type BotReport = {
  status: "green" | "flag";
  score: number;
  summary: string;
  checks: BotCheckItem[];
  linkTree: LinkTreeItem[];
};

/** Creator verification request shown in the Developer Review Queue (never carries passwordHash). */
export type VerificationRequest = {
  id: string;
  username: string;
  email: string;
  artistName: string;
  handle: string;
  specialization: string;
  setup: string;
  city: string;
  spotifyUrl: string;
  spotifyListeners: number;
  fee: number;
  localBuzz: string;
  demoTitle: string;
  bio: string;
  vibe: Vibe[];
  interests: Interest[];
  botReport: BotReport;
  status: VerificationRequestStatus;
  createdAt: string;
  reviewedAt: string | null;
};
