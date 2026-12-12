// Six months of fictional history so the dashboards have something to show while testing:
// two extra demo businesses, one campaign per business per month, posts, views and revenue.
// Everything here is marked `demo: true`. It's deterministic: the same seed gives the same history.
import { randomUUID } from "node:crypto";
import { CREATORS } from "@/data/creators";
import { fallbackCampaign, fallbackOffer } from "@/lib/templates";
import type { Brief, Creator, OfferStatus, SentCampaign, SentOffer } from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";

export const DEMO_BUSINESSES = [
  { username: "demo.business", brand: "Halcyon", products: ["Pulse speaker", "Echo headphones", "Drift Mini", "Night Bus playlist", "Pulse Max", "Drift case"], interests: ["music", "festivals", "electronic"] },
  { username: "vela.drinks", brand: "Vela", products: ["Vela Lime", "Vela Zero", "Vela Berry", "Vela Cold Brew", "Vela Mint", "Vela Summer pack"], interests: ["food", "festivals", "lifestyle"] },
  { username: "urban.thread", brand: "Urban Thread", products: ["Spring drop", "Festival capsule", "Denim week", "Studio tees", "Winter layers", "Holiday drop"], interests: ["fashion", "lifestyle", "art"] },
] as const satisfies readonly { username: string; brand: string; products: readonly string[]; interests: readonly Interest[] }[];

export const DEV_DEMO_PARTNERS = [
  { username: "demo.business", brand: "Halcyon Audio", interests: ["music", "festivals", "electronic"] as const },
  { username: "vela.drinks", brand: "Vela Drinks", interests: ["food", "festivals", "lifestyle"] as const },
  { username: "urban.thread", brand: "Urban Thread", interests: ["fashion", "lifestyle", "art"] as const },
  { username: "kova.roastery", brand: "Kova Roastery", interests: ["food", "lifestyle", "music"] as const },
  { username: "solis.active", brand: "Solis Active", interests: ["sports", "lifestyle", "festivals"] as const },
] as const;

const MONTHS_BACK = 5; // this month plus five before it

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Seeded = { campaigns: SentCampaign[]; offers: SentOffer[] };

/** Builds the history for the given business ids (same order as DEMO_BUSINESSES). */
export function buildHistory(businessIds: string[], now = new Date()): Seeded {
  const rand = rng(20261212);
  const between = (a: number, b: number) => a + rand() * (b - a);
  const pickN = <T,>(list: T[], n: number) => [...list].sort(() => rand() - 0.5).slice(0, n);
  const out: Seeded = { campaigns: [], offers: [] };

  DEMO_BUSINESSES.forEach((biz, b) => {
    const businessId = businessIds[b];
    if (!businessId) return;
    for (let back = MONTHS_BACK; back >= 0; back--) {
      // The two smaller brands skip a month now and then.
      if (b > 0 && rand() < 0.15) continue;
      const monthStart = new Date(now.getFullYear(), now.getMonth() - back, 1, 10);
      const created = new Date(monthStart);
      created.setDate(1 + Math.floor(between(0, back === 0 ? Math.max(1, now.getDate() - 7) : 18)));
      if (created > now) created.setTime(now.getTime() - 6 * 864e5);

      const cast = pickN(CREATORS, 4 + Math.floor(rand() * 3));
      const product = biz.products[MONTHS_BACK - back];
      const brief = demoBrief(biz.brand, product, [...biz.interests], cast);
      const plan = fallbackCampaign(brief, cast);
      plan.pieces.forEach((p, i) => (p.date = shortDate(addDays(created, 8 + i * 2))));

      const campaignId = randomUUID();
      let spent = 0;
      for (const c of cast) {
        const fee = Math.max(100, Math.round((c.fee * between(0.8, 1.1)) / 50) * 50);
        const roll = rand();
        const status: OfferStatus = roll < 0.12 ? "declined" : "accepted";
        const postedAt = addDays(created, Math.floor(between(4, 13)));
        const posted = status === "accepted" && postedAt < now;
        if (posted) spent += fee;
        const base = fallbackOffer(brief, c);
        const answeredAt = addDays(created, 1);
        out.offers.push({
          id: randomUUID(),
          campaignId,
          businessId,
          creatorId: c.id,
          brand: biz.brand,
          product,
          offer: { ...base, fee, fairness: fee > c.fee ? "above" : fee === c.fee ? "fair" : "below", postBy: shortDate(addDays(created, 14)) },
          status,
          note: "",
          createdAt: created.toISOString(),
          answeredAt: (answeredAt < now ? answeredAt : now).toISOString(),
          seenByCreator: true,
          seenByBusiness: true,
          post: posted
            ? {
                platform: c.platforms[0],
                url: `https://example.com/demo-post/${c.id}-${created.getMonth() + 1}`,
                views: Math.round((c.followers * between(0.4, 2.2) * (c.engagement / 7)) / 10) * 10,
                postedAt: postedAt.toISOString(),
                viewsUpdatedAt: postedAt.toISOString(),
              }
            : null,
          demo: true,
        });
      }
      out.campaigns.push({
        id: campaignId,
        businessId,
        brief,
        campaign: { ...plan, spent },
        creatorIds: cast.map((c) => c.id),
        createdAt: created.toISOString(),
        // The newest campaign has no revenue yet, so the dashboard can ask for it.
        revenue: back === 0 || spent === 0 ? null : Math.round((spent * between(1.4, 3.8)) / 10) * 10,
        demo: true,
      });
    }
  });
  return out;
}

function demoBrief(brand: string, product: string, interests: Interest[], cast: Creator[]): Brief {
  const budget = Math.round(cast.reduce((s, c) => s + c.fee, 0) / 100) * 100;
  return {
    brand,
    product,
    summary: `${brand} is launching ${product} for fans aged 18 to 30.`,
    budget,
    audienceAge: [18, 30],
    country: "Romania",
    platforms: ["tiktok", "instagram"],
    interests,
    vibe: ["energetic", "authentic"] as Vibe[],
    creatorsWanted: cast.length,
  };
}

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function dateInMonth(now: Date, monthsBack: number, preferredDay: number): Date {
  const year = now.getFullYear();
  const month = now.getMonth() - monthsBack;
  const maxDay = monthsBack === 0 ? Math.max(1, now.getDate() - 1) : 26;
  const day = Math.min(preferredDay, maxDay);
  const d = new Date(year, month, day, 11, 0, 0);
  return d > now ? new Date(now.getTime() - 3600_000) : d;
}

/**
 * Builds rich, realistic 6-month baseline demo data exclusively for the developer account (`regele`),
 * covering both Business view (sent campaigns, spend, revenue, views, creators) and Creator view
 * (offers from pretend businesses, earned revenue, views, pending & to-post items).
 * New real campaigns/offers created during the demo are saved with `demo: false` and add on top.
 */
export function buildDevDemoHistory(
  devUserId: string,
  devCreatorId: string,
  partnerIds: Record<string, string>,
  now = new Date(),
): { businessSide: Seeded; creatorSide: Seeded } {
  const businessSide: Seeded = { campaigns: [], offers: [] };
  const creatorSide: Seeded = { campaigns: [], offers: [] };

  // --- A. Business view baseline for `regele` (6 monthly campaigns with rising growth) ---
  const bizDrops: {
    back: number;
    brand: string;
    product: string;
    interests: Interest[];
    creatorIndices: number[];
    revenue: number | null;
    active?: boolean;
  }[] = [
    { back: 5, brand: "Kova Roastery", product: "Cold Brew Reserve", interests: ["food", "lifestyle", "music"], creatorIndices: [0, 3, 7, 11], revenue: 4250 },
    { back: 4, brand: "Solis Active", product: "Summer Run Capsule", interests: ["sports", "lifestyle", "festivals"], creatorIndices: [1, 4, 8, 12], revenue: 5400 },
    { back: 3, brand: "Halcyon Audio", product: "Studio Monitor Mini", interests: ["music", "electronic", "festivals"], creatorIndices: [2, 5, 9, 13, 16], revenue: 7350 },
    { back: 2, brand: "Vela Drinks", product: "Botanical Zero Pack", interests: ["food", "festivals", "lifestyle"], creatorIndices: [0, 6, 10, 14, 17], revenue: 8900 },
    { back: 1, brand: "Nordic Streetwear", product: "Autumn Tour Drop", interests: ["fashion", "music", "hiphop"], creatorIndices: [1, 3, 7, 11, 15, 18], revenue: 11600 },
    { back: 0, brand: "Pulse Audio", product: "Winter Edition Earbuds", interests: ["music", "festivals", "electronic"], creatorIndices: [0, 2, 4, 9, 12], revenue: null, active: true },
  ];

  const viewMultipliers = [1.15, 1.35, 1.6, 1.25, 1.45, 1.8];

  for (const drop of bizDrops) {
    const cast = drop.creatorIndices.map((idx) => CREATORS[idx % CREATORS.length]);
    const created = dateInMonth(now, drop.back, drop.active ? 2 : 6);
    const brief = demoBrief(drop.brand, drop.product, drop.interests, cast);
    const plan = fallbackCampaign(brief, cast);
    plan.pieces.forEach((p, i) => (p.date = shortDate(addDays(created, 6 + i * 2))));

    const campaignId = randomUUID();
    let spent = 0;

    cast.forEach((c, idx) => {
      const fee = Math.max(250, Math.round((c.fee * (0.95 + (idx % 3) * 0.1)) / 50) * 50);
      const base = fallbackOffer(brief, c);

      let status: OfferStatus = "accepted";
      let note = "";
      let seenByBusiness = true;
      let posted = true;

      if (drop.active) {
        if (idx === 3) {
          // Accepted, awaiting post -> shows committed spend on Business Dashboard
          status = "accepted";
          posted = false;
        } else if (idx === 4) {
          // Creator suggested a change -> shows unread answer badge on Sent Campaigns
          status = "suggested";
          note = "Love the Winter Edition brief! Can we add 2 backstage Instagram Stories for +€100?";
          seenByBusiness = false;
          posted = false;
        }
      }

      const postedAt = dateInMonth(now, drop.back, drop.active ? Math.min(now.getDate(), 4 + idx * 2) : 12 + idx * 2);
      const answeredAt = addDays(created, 1);
      if (posted) spent += fee;

      businessSide.offers.push({
        id: randomUUID(),
        campaignId,
        businessId: devUserId,
        creatorId: c.id,
        brand: drop.brand,
        product: drop.product,
        offer: {
          ...base,
          fee,
          fairness: fee > c.fee ? "above" : fee === c.fee ? "fair" : "below",
          postBy: shortDate(addDays(created, 14)),
        },
        status,
        note,
        createdAt: created.toISOString(),
        answeredAt: (answeredAt < now ? answeredAt : now).toISOString(),
        seenByCreator: true,
        seenByBusiness,
        post: posted
          ? {
              platform: c.platforms[0],
              url: `https://example.com/demo-post/${c.id}-${drop.back}`,
              views: Math.round((c.followers * viewMultipliers[idx % viewMultipliers.length] * (c.engagement / 6.5)) / 100) * 100,
              postedAt: postedAt.toISOString(),
              viewsUpdatedAt: postedAt.toISOString(),
            }
          : null,
        demo: true,
      });
    });

    businessSide.campaigns.push({
      id: campaignId,
      businessId: devUserId,
      brief,
      campaign: { ...plan, spent },
      creatorIds: cast.map((c) => c.id),
      createdAt: created.toISOString(),
      revenue: drop.revenue,
      demo: true,
    });
  }

  // --- B. Creator view baseline for `regele` (offers from 5 pretend businesses over 6 months) ---
  const devCreatorStub: Creator = {
    id: devCreatorId,
    name: "Regele STN",
    handle: "@regelestn",
    niche: "Live music & culture",
    city: "Bucharest",
    country: "Romania",
    platforms: ["tiktok", "instagram", "youtube"],
    followers: 125000,
    engagement: 7.4,
    audienceAge: [18, 30],
    audienceInterests: ["music", "pop", "festivals"],
    tags: ["music", "pop", "festivals", "lifestyle"],
    vibe: ["authentic", "energetic", "bold"],
    fee: 750,
    bio: "Live music creator and producer based in Bucharest.",
  };

  const creatorDeals: {
    back: number;
    day: number;
    partnerUsername: string;
    product: string;
    fee: number;
    views: number;
    status: OfferStatus;
    posted: boolean;
    seenByCreator: boolean;
    platform: "tiktok" | "instagram" | "youtube";
  }[] = [
    { back: 5, day: 8, partnerUsername: "demo.business", product: "Echo Headphones", fee: 600, views: 46200, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    { back: 5, day: 18, partnerUsername: "vela.drinks", product: "Vela Lime Launch", fee: 500, views: 34800, status: "accepted", posted: true, seenByCreator: true, platform: "instagram" },
    { back: 4, day: 7, partnerUsername: "urban.thread", product: "Festival Capsule", fee: 700, views: 58400, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    { back: 4, day: 19, partnerUsername: "kova.roastery", product: "Iced Matcha Tonic", fee: 550, views: 44900, status: "accepted", posted: true, seenByCreator: true, platform: "instagram" },
    { back: 3, day: 6, partnerUsername: "solis.active", product: "Trail Runner Kit", fee: 800, views: 72600, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    { back: 3, day: 17, partnerUsername: "demo.business", product: "Drift Mini Speaker", fee: 750, views: 65300, status: "accepted", posted: true, seenByCreator: true, platform: "youtube" },
    { back: 2, day: 5, partnerUsername: "vela.drinks", product: "Vela Zero Pack", fee: 750, views: 81400, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    { back: 2, day: 16, partnerUsername: "kova.roastery", product: "Single Origin Drop", fee: 850, views: 88900, status: "accepted", posted: true, seenByCreator: true, platform: "instagram" },
    { back: 1, day: 6, partnerUsername: "urban.thread", product: "Studio Tees Drop", fee: 900, views: 96500, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    { back: 1, day: 18, partnerUsername: "solis.active", product: "Autumn Performance Set", fee: 1050, views: 114200, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    // Current month: 2 posted + 1 accepted awaiting post + 2 fresh pending direct offers
    { back: 0, day: 2, partnerUsername: "demo.business", product: "Pulse ANC Headphones", fee: 1100, views: 124800, status: "accepted", posted: true, seenByCreator: true, platform: "tiktok" },
    { back: 0, day: 4, partnerUsername: "kova.roastery", product: "Winter Espresso Blend", fee: 850, views: 91400, status: "accepted", posted: true, seenByCreator: true, platform: "instagram" },
    { back: 0, day: 6, partnerUsername: "urban.thread", product: "Winter Studio Capsule", fee: 900, views: 0, status: "accepted", posted: false, seenByCreator: true, platform: "tiktok" },
    { back: 0, day: 8, partnerUsername: "vela.drinks", product: "Vela Berry Winter Pack", fee: 750, views: 0, status: "pending", posted: false, seenByCreator: false, platform: "tiktok" },
    { back: 0, day: 10, partnerUsername: "solis.active", product: "Urban Runner Drop", fee: 950, views: 0, status: "pending", posted: false, seenByCreator: false, platform: "instagram" },
  ];

  for (const deal of creatorDeals) {
    const partner = DEV_DEMO_PARTNERS.find((p) => p.username === deal.partnerUsername);
    const partnerBizId = partnerIds[deal.partnerUsername];
    if (!partner || !partnerBizId) continue;

    const created = dateInMonth(now, deal.back, deal.day);
    const postedAt = dateInMonth(now, deal.back, deal.back === 0 ? Math.min(now.getDate(), deal.day + 2) : deal.day + 5);
    const brief = demoBrief(partner.brand, deal.product, [...partner.interests], [devCreatorStub]);
    brief.budget = deal.fee;
    const plan = fallbackCampaign(brief, [devCreatorStub]);
    const base = fallbackOffer(brief, devCreatorStub);
    const campaignId = randomUUID();

    creatorSide.campaigns.push({
      id: campaignId,
      businessId: partnerBizId,
      brief,
      campaign: { ...plan, spent: deal.posted ? deal.fee : 0 },
      creatorIds: [devCreatorId],
      createdAt: created.toISOString(),
      revenue: deal.posted ? Math.round((deal.fee * 2.8) / 10) * 10 : null,
      demo: true,
    });

    creatorSide.offers.push({
      id: randomUUID(),
      campaignId,
      businessId: partnerBizId,
      creatorId: devCreatorId,
      brand: partner.brand,
      product: deal.product,
      offer: {
        ...base,
        fee: deal.fee,
        fairness: deal.fee > devCreatorStub.fee ? "above" : deal.fee === devCreatorStub.fee ? "fair" : "below",
        postBy: shortDate(addDays(created, 14)),
      },
      status: deal.status,
      note: "",
      createdAt: created.toISOString(),
      answeredAt: deal.status === "pending" ? null : (addDays(created, 1) < now ? addDays(created, 1) : now).toISOString(),
      seenByCreator: deal.seenByCreator,
      seenByBusiness: true,
      post: deal.posted
        ? {
            platform: deal.platform,
            url: `https://example.com/demo-post/regele-${deal.partnerUsername}-${deal.back}`,
            views: deal.views,
            postedAt: postedAt.toISOString(),
            viewsUpdatedAt: postedAt.toISOString(),
          }
        : null,
      demo: true,
    });
  }

  return { businessSide, creatorSide };
}
