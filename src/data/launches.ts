// Example launches for the live demo on the home page. Each one is a normal brief,
// scored by the same matcher as a real one, so the demo can never drift from the product.
import { CREATORS } from "./creators";
import { PAPERS } from "./looks";
import { explain, fitScore, scoreParts } from "@/lib/scoring";
import type { Brief, Match } from "@/lib/types";

const base = { brand: "Halcyon", summary: "", country: "Romania", creatorsWanted: 3 } as const;

export const LAUNCHES = [
  {
    id: "earbuds",
    label: "Festival earbuds",
    question: "Who should launch your festival earbuds?",
    paper: "#ffbe2e",
    brief: {
      ...base,
      product: "Drift",
      budget: 5000,
      audienceAge: [18, 28],
      platforms: ["tiktok", "instagram"],
      interests: ["music", "nightlife", "festivals"],
      vibe: ["energetic", "authentic"],
    },
  },
  {
    id: "skincare",
    label: "Vegan skincare",
    question: "Who should launch your vegan skincare?",
    paper: PAPERS.blush,
    brief: {
      ...base,
      product: "Fern",
      budget: 4500,
      audienceAge: [20, 34],
      platforms: ["instagram", "tiktok"],
      interests: ["beauty", "sustainability", "lifestyle"],
      vibe: ["aesthetic", "wholesome"],
    },
  },
  {
    id: "student-card",
    label: "Student bank card",
    question: "Who should launch your student bank card?",
    paper: PAPERS.sky,
    brief: {
      ...base,
      product: "Campus",
      budget: 3000,
      audienceAge: [18, 24],
      platforms: ["tiktok", "instagram"],
      interests: ["student life", "comedy", "lifestyle"],
      vibe: ["funny", "authentic"],
    },
  },
  {
    id: "headset",
    label: "Gaming headset",
    question: "Who should launch your gaming headset?",
    paper: PAPERS.lilac,
    brief: {
      ...base,
      product: "Echo",
      budget: 7500,
      audienceAge: [16, 26],
      platforms: ["tiktok", "youtube"],
      interests: ["gaming", "tech", "comedy"],
      vibe: ["funny", "nerdy"],
    },
  },
] as const satisfies readonly { id: string; label: string; question: string; paper: string; brief: unknown }[];

export type Launch = (typeof LAUNCHES)[number];

/** Seven people for the stage: the four best fits, and the three biggest names that aren't among them. */
export function castFor(launch: Launch): { people: Match[]; best: string } {
  const brief: Brief = launch.brief as unknown as Brief;
  const scored = CREATORS.map((creator) => {
    const parts = scoreParts(brief, creator);
    const fit = fitScore(parts);
    return { creator, parts, fit, ...explain(brief, creator, parts, fit) };
  }).sort((a, b) => b.fit - a.fit);
  const fits = scored.slice(0, 4);
  const famous = scored
    .slice(4)
    .sort((a, b) => b.creator.followers - a.creator.followers)
    .slice(0, 3);
  // Alternate, so the stage stays balanced whichever way you look at it. The last two sit out on phones.
  return { people: [famous[0], fits[1], fits[0], famous[1], fits[2], famous[2], fits[3]], best: fits[0].creator.id };
}

const MOST_FOLLOWERS = Math.max(...CREATORS.map((c) => c.followers));

/** How big someone stands, 0 to 1. The smallest is still readable as a person. */
export const sizeByFit = (fit: number) => 0.36 + 0.64 * Math.min(1, Math.max(0, (fit - 25) / 70));
export const sizeByFollowers = (n: number, most = MOST_FOLLOWERS) => 0.36 + 0.64 * Math.min(1, n / most);
