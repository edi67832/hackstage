// Offline brief reader. Used when there is no AI key or the AI is slow,
// so the demo never depends on wifi. Keyword-based, deliberately simple.
import type { Brief } from "./types";
import {
  COUNTRY_WORDS,
  INTERESTS,
  INTEREST_SYNONYMS,
  PLATFORMS,
  VIBES,
  type Interest,
  type Platform,
  type Vibe,
} from "./vocab";

export const DEMO_BRIEF_TEXT =
  "We're Halcyon and we're launching Drift, wireless earbuds made for festivals. " +
  "Budget is €5,000. We want Romanian creators whose fans are 18 to 28 and into music, nightlife and festivals. " +
  "Mostly TikTok and Instagram. The vibe should feel energetic and authentic, never fake.";

function words(text: string): string {
  return ` ${text.toLowerCase().replace(/[^\p{L}\p{N}€\s-]/gu, " ")} `;
}

function has(text: string, word: string): boolean {
  return text.includes(` ${word} `) || text.includes(` ${word}s `);
}

export function parseBriefLocally(raw: string): Brief {
  const text = words(raw);

  const budgetMatch =
    raw.match(/€\s?([\d.,]+)\s?(k)?/i) ??
    raw.match(/([\d.,]+)\s?(k)?\s?(?:€|eur|euro)/i) ??
    raw.match(/budget[^\d]{0,15}([\d.,]+)\s?(k)?/i);
  let budget = 5000;
  if (budgetMatch) {
    const n = Number(budgetMatch[1].replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."));
    if (!Number.isNaN(n)) budget = budgetMatch[2] ? n * 1000 : n;
  }

  const ageMatch = raw.match(/(\d{2})\s?(?:-|–|to|and)\s?(\d{2})/);
  const audienceAge: [number, number] = ageMatch
    ? [Number(ageMatch[1]), Number(ageMatch[2])]
    : [18, 30];

  const interests = new Set<Interest>();
  for (const i of INTERESTS) if (has(text, i)) interests.add(i);
  for (const [w, i] of Object.entries(INTEREST_SYNONYMS)) if (has(text, w)) interests.add(i);

  const vibe = VIBES.filter((v) => has(text, v)) as Vibe[];

  const platforms = PLATFORMS.filter(
    (p) => has(text, p) || (p === "instagram" && has(text, "insta")) || (p === "instagram" && has(text, "reel")),
  ) as Platform[];

  let country: string | null = null;
  for (const [w, c] of Object.entries(COUNTRY_WORDS)) if (has(text, w)) country = c;

  const brandMatch = raw.match(/[Ww]e(?:'re|’re| are)\s+([A-Z][\w-]+)/);
  const productMatch = raw.match(/launching\s+([A-Z][\w-]+)/);

  const brand = brandMatch?.[1] ?? "Your brand";
  const product = productMatch?.[1] ?? "your launch";

  return {
    brand,
    product,
    summary: `${brand} wants creators whose fans are ${audienceAge[0]} to ${audienceAge[1]}${
      interests.size ? ` and into ${[...interests].slice(0, 3).join(", ")}` : ""
    }.`,
    budget,
    audienceAge,
    country,
    platforms,
    interests: [...interests],
    vibe,
    creatorsWanted: 3,
  };
}
