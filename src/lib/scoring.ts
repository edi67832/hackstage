// The matcher. Plain code, no AI: same brief in, same ranking out.
// Steps: hard filters, then a weighted score, then plain-language reasons.
import type { Brief, Creator, Match, MatchResult, ScoreParts } from "./types";
import { PLATFORM_LABEL } from "./vocab";

export const WEIGHTS: ScoreParts = {
  audience: 0.3,
  content: 0.25,
  engagement: 0.2,
  budget: 0.15,
  brand: 0.1,
};

/** Creators below this fit go to "Didn't make the cut". */
export const CUT_LINE = 55;
const LINEUP_SIZE = 9; // one lead card plus eight fills the casting wall evenly

const clamp = (n: number) => Math.max(0, Math.min(1, n));

function overlap<T>(a: readonly T[], b: readonly T[]): T[] {
  return a.filter((x) => b.includes(x));
}

function ageOverlap(a: [number, number], b: [number, number]): number {
  const shared = Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
  const span = Math.max(1, b[1] - b[0]);
  return clamp(shared / span);
}

export function perCreatorBudget(brief: Brief): number {
  return brief.budget / Math.max(1, brief.creatorsWanted);
}

export function scoreParts(brief: Brief, c: Creator): ScoreParts {
  const wanted = brief.interests.length ? brief.interests : [];
  const interestHits = overlap(wanted, c.audienceInterests).length;
  const audience =
    0.6 * ageOverlap(brief.audienceAge, c.audienceAge) +
    0.4 * (wanted.length ? clamp(interestHits / Math.min(3, wanted.length)) : 0.5);

  const tagHits = overlap(wanted, c.tags).length;
  const content = wanted.length ? clamp(tagHits / Math.min(3, wanted.length)) : 0.5;

  // 10% of followers reacting is exceptional; 2% is weak.
  const engagement = clamp((c.engagement - 1.5) / 9);

  const share = perCreatorBudget(brief);
  const budget = c.fee <= share ? 1 : clamp(1 - (c.fee - share) / share);

  const vibeHits = overlap(brief.vibe, c.vibe).length;
  const brand = brief.vibe.length ? clamp(vibeHits / Math.min(2, brief.vibe.length)) : 0.5;

  return { audience, content, engagement, budget, brand };
}

export function fitScore(parts: ScoreParts): number {
  const total =
    parts.audience * WEIGHTS.audience +
    parts.content * WEIGHTS.content +
    parts.engagement * WEIGHTS.engagement +
    parts.budget * WEIGHTS.budget +
    parts.brand * WEIGHTS.brand;
  return Math.round(total * 100);
}

function passesFilters(brief: Brief, c: Creator): boolean {
  if (brief.country && c.country !== brief.country) return false;
  if (brief.platforms.length && !overlap(brief.platforms, c.platforms).length) return false;
  if (c.fee > brief.budget) return false;
  return true;
}

const fmtK = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}K` : `${n}`);

/** Plain-language reasons built only from real data. The AI may reword these later. */
export function explain(brief: Brief, c: Creator, parts: ScoreParts, fit: number) {
  const reasons: { weight: number; text: string }[] = [];
  const sharedInterests = overlap(brief.interests, c.audienceInterests);
  const share = perCreatorBudget(brief);

  if (sharedInterests.length >= 2) {
    reasons.push({
      weight: parts.audience,
      text: `Their fans are into ${sharedInterests.slice(0, 2).join(" and ")}`,
    });
  } else if (sharedInterests.length === 1) {
    reasons.push({ weight: parts.audience * 0.8, text: `Their fans are into ${sharedInterests[0]}` });
  }
  if (ageOverlap(brief.audienceAge, c.audienceAge) >= 0.7) {
    reasons.push({
      weight: 0.7,
      text: `Most fans are ${c.audienceAge[0]} to ${c.audienceAge[1]}, right in your range`,
    });
  }
  if (c.engagement >= 6.5) {
    reasons.push({
      weight: parts.engagement + 0.2,
      text: `${Math.round(c.engagement)}% of followers react to a post, which is very high`,
    });
  }
  if (c.fee <= share) {
    const left = Math.floor((brief.budget - c.fee) / Math.max(c.fee, 1));
    reasons.push({
      weight: 0.5,
      text: left >= 2 ? `€${c.fee} leaves room for ${left} more creators like this` : `€${c.fee} fits your budget`,
    });
  }
  const sharedVibe = overlap(brief.vibe, c.vibe);
  if (sharedVibe.length) {
    reasons.push({ weight: parts.brand * 0.6, text: `Feels ${sharedVibe.join(" and ")}, like your brand` });
  }
  const onPlatforms = overlap(brief.platforms, c.platforms);
  if (onPlatforms.length && reasons.length < 3) {
    reasons.push({
      weight: 0.2,
      text: `Posts on ${onPlatforms.map((p) => PLATFORM_LABEL[p]).join(" and ")}`,
    });
  }

  let headline: string;
  if (fit < CUT_LINE && parts.content >= 0.6 && parts.budget < 0.5) headline = "Good fit, but over budget";
  else if (fit < CUT_LINE && c.followers >= 150000) headline = "Huge audience, wrong crowd";
  else if (fit < CUT_LINE) headline = "Not the crowd you're after";
  else if (c.engagement >= 8 && c.followers < 50000) headline = "Small crowd that really listens";
  else if (parts.audience >= 0.85 && parts.content >= 0.85) headline = "Their fans are your customers";
  else if (c.engagement >= 7) headline = "Followers who really react";
  else if (c.fee <= share * 0.35) headline = "A lot of fit for the fee";
  else if (overlap(brief.interests, c.tags).length) headline = `Already posts about ${overlap(brief.interests, c.tags).at(-1)}`;
  else if (parts.brand >= 1) headline = "Feels just like your brand";
  else headline = "Solid fit for this launch";

  const weak: string[] = [];
  if (fit < CUT_LINE) {
    if (parts.audience < 0.6) weak.push(`${fmtK(c.followers)} followers, but few match your crowd`);
    if (parts.content < 0.6) weak.push(`Posts about ${c.tags.slice(0, 2).join(" and ")}, not your world`);
    if (parts.budget < 0.6) weak.push(`€${c.fee} is a big part of your budget`);
  }

  const best = reasons.sort((a, b) => b.weight - a.weight).map((r) => r.text);
  return { headline, reasons: (fit < CUT_LINE ? weak.concat(best) : best).slice(0, 3) };
}

export function matchCreators(brief: Brief, creators: Creator[]): MatchResult {
  const scored: Match[] = creators
    .filter((c) => passesFilters(brief, c))
    .map((creator) => {
      const parts = scoreParts(brief, creator);
      const fit = fitScore(parts);
      return { creator, parts, fit, ...explain(brief, creator, parts, fit) };
    })
    .sort((a, b) => b.fit - a.fit);

  const lineup = scored.filter((m) => m.fit >= CUT_LINE).slice(0, LINEUP_SIZE);
  // Show the biggest accounts that missed: the "followers aren't fit" moment.
  const cut = scored
    .filter((m) => m.fit < CUT_LINE)
    .sort((a, b) => b.creator.followers - a.creator.followers)
    .slice(0, 3);
  return { lineup, cut };
}
