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
