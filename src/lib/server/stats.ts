// Dashboard numbers, worked out from campaigns and offers.
//
// When things count:
// - Money spent (business) and earned (creator), and views: in the month the post went live.
// - Offers and creators interacted with: in the month the offer was sent.
// - Revenue: in the month the campaign was sent.
// - Partners (creator side): businesses the creator posted for, in the month of the post.
import type { BusinessStats, Creator, CreatorStats, MonthKey, OfferStatus, PartnerMonth, SentCampaign, SentOffer } from "@/lib/types";

export const MONTHS = 6;

export function monthKey(d: Date): MonthKey {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** The last `n` months, oldest first, ending with this one. */
export function lastMonths(n = MONTHS, now = new Date()): MonthKey[] {
  return Array.from({ length: n }, (_, i) => monthKey(new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1)));
}

const keyOf = (iso: string) => monthKey(new Date(iso));

function bump(byMonth: Record<MonthKey, PartnerMonth>, month: MonthKey, patch: Partial<PartnerMonth>) {
  const m = (byMonth[month] ??= { offers: 0, posted: 0, money: 0, views: 0 });
  for (const [k, v] of Object.entries(patch) as [keyof PartnerMonth, number][]) m[k] += v;
}

export function businessStats(data: { campaigns: SentCampaign[]; offers: SentOffer[]; creators: Creator[] }): BusinessStats {
  const keys = lastMonths();
  const months = keys.map((month) => ({ month, spent: 0, revenue: 0, views: 0, creators: 0 }));
  const at = (k: MonthKey) => months.find((m) => m.month === k);

  const seen = new Map<MonthKey, Set<string>>();
  for (const o of data.offers) {
    const sent = keyOf(o.createdAt);
    if (!seen.has(sent)) seen.set(sent, new Set());
    seen.get(sent)!.add(o.creatorId);
    if (o.post) {
      const m = at(keyOf(o.post.postedAt));
      if (m) {
        m.spent += o.offer.fee;
        m.views += o.post.views;
      }
    }
  }
  for (const m of months) m.creators = seen.get(m.month)?.size ?? 0;
  for (const c of data.campaigns) {
    const m = at(keyOf(c.createdAt));
    if (m && c.revenue) m.revenue += c.revenue;
  }

  const names = new Map(data.creators.map((c) => [c.id, c]));
  const byCreator = new Map<string, BusinessStats["creators"][number]>();
  const newestFirst = [...data.offers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const o of newestFirst) {
    let row = byCreator.get(o.creatorId);
    if (!row) {
      const c = names.get(o.creatorId);
      row = {
        id: o.creatorId,
        name: c?.name ?? o.creatorId,
        niche: c?.niche ?? "",
        lastStatus: o.post ? "posted" : (o.status as OfferStatus),
        byMonth: {},
      };
      byCreator.set(o.creatorId, row);
    }
    bump(row.byMonth, keyOf(o.createdAt), { offers: 1 });
    if (o.post) bump(row.byMonth, keyOf(o.post.postedAt), { posted: 1, money: o.offer.fee, views: o.post.views });
  }

  const postedCampaigns = new Set(data.offers.filter((o) => o.post).map((o) => o.campaignId));
  return {
    role: "business",
    months,
    creators: [...byCreator.values()],
    committed: data.offers.filter((o) => o.status === "accepted" && !o.post).reduce((s, o) => s + o.offer.fee, 0),
    missingRevenue: data.campaigns
      .filter((c) => c.revenue === null && postedCampaigns.has(c.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({ id: c.id, title: c.campaign.title, product: c.brief.product })),
  };
}

export function creatorStats(data: { offers: SentOffer[] }): CreatorStats {
  const keys = lastMonths();
  const months = keys.map((month) => ({ month, earned: 0, views: 0, offers: 0, partners: 0 }));
  const at = (k: MonthKey) => months.find((m) => m.month === k);
  const partnersIn = new Map<MonthKey, Set<string>>();
  const byBusiness = new Map<string, CreatorStats["partners"][number]>();

  for (const o of data.offers) {
    const sent = at(keyOf(o.createdAt));
    if (sent) sent.offers += 1;
    let row = byBusiness.get(o.businessId);
    if (!row) {
      row = { businessId: o.businessId, brands: [], byMonth: {} };
      byBusiness.set(o.businessId, row);
    }
    if (!row.brands.includes(o.brand)) row.brands.push(o.brand);
    bump(row.byMonth, keyOf(o.createdAt), { offers: 1 });
    if (o.post) {
      const k = keyOf(o.post.postedAt);
      bump(row.byMonth, k, { posted: 1, money: o.offer.fee, views: o.post.views });
      const m = at(k);
      if (m) {
        m.earned += o.offer.fee;
        m.views += o.post.views;
      }
      if (!partnersIn.has(k)) partnersIn.set(k, new Set());
      partnersIn.get(k)!.add(o.businessId);
    }
  }
  for (const m of months) m.partners = partnersIn.get(m.month)?.size ?? 0;

  return {
    role: "creator",
    months,
    partners: [...byBusiness.values()],
    toPost: data.offers
      .filter((o) => o.status === "accepted" && !o.post)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((o) => ({ id: o.id, brand: o.brand, product: o.product, fee: o.offer.fee, postBy: o.offer.postBy })),
    pending: data.offers.filter((o) => o.status === "pending").length,
  };
}
