// The app's data access layer backed by Supabase (PostgreSQL).
// Server-only: route handlers call these functions, never Supabase directly.
import { randomUUID } from "node:crypto";
import { CREATORS } from "@/data/creators";
import type { Look } from "@/data/looks";
import { LookSchema } from "@/lib/look-schema";
import type {
  Brief,
  Campaign,
  Creator,
  Offer,
  OfferStatus,
  OpenerNominee,
  Platform,
  Post,
  Role,
  ScoutApplication,
  ScoutApplicationStatus,
  SentCampaign,
  SentOffer,
  SlotSponsorship,
  TicketOrder,
  VerificationRequest,
  VerificationRequestStatus,
  VerifiedArtistProfile,
} from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";
import { runBotVerification, runBotVerificationWithAI, type VerificationInput } from "./bot-verify";
import { DEMO_BUSINESSES, DEV_DEMO_PARTNERS, buildDevDemoHistory, buildHistory } from "./history";
import { hashPassword } from "./password";
import { getSupabaseAdmin } from "./supabase";

export type UserRecord = {
  id: string;
  username: string;
  passwordHash: string;
  role: Role;
  creatorId?: string;
  createdAt: string;
};

/** A creator profile. `listed` is false until a new creator fills in their profile. */
export type CreatorRecord = Creator & { userId: string | null; listed: boolean };

type SessionRecord = { tokenHash: string; userId: string; expiresAt: string };

export type VerificationRequestRecord = VerificationRequest & { passwordHash: string };

const DB_VERSION = 3;
/** Every seeded creator signs in with firstname.lastname and this password. */
export const SEED_CREATOR_PASSWORD = "creator123";
/** A ready-made business account for testing. */
export const SEED_BUSINESS = { username: "demo.business", password: "business123" };

/** "Rareș Costache" → "rares.costache" */
export function seedUsername(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ".");
}

// ---------- Row mappers (snake_case DB rows <-> camelCase app types) ----------

type UserRow = {
  id: string;
  username: string;
  password_hash: string;
  role: Role;
  creator_id: string | null;
  created_at: string;
};

type CreatorRow = {
  id: string;
  user_id: string | null;
  listed: boolean;
  name: string;
  handle: string;
  niche: string;
  city: string;
  country: string;
  platforms: Platform[];
  followers: number;
  engagement: number;
  audience_age: [number, number];
  audience_interests: Interest[];
  tags: Interest[];
  vibe: Vibe[];
  fee: number;
  bio: string;
  /** The character they made in the editor, as JSON. Null means they kept the one they started with. */
  photo: string | null;
};

type CampaignRow = {
  id: string;
  business_id: string;
  brief: Brief;
  campaign: Campaign;
  creator_ids: string[];
  created_at: string;
  revenue: number | null;
  demo: boolean;
};

type OfferRow = {
  id: string;
  campaign_id: string;
  business_id: string;
  creator_id: string;
  brand: string;
  product: string;
  offer: Offer;
  status: OfferStatus;
  note: string;
  created_at: string;
  answered_at: string | null;
  seen_by_creator: boolean;
  seen_by_business: boolean;
  post: Post | null;
  demo: boolean;
};

type TicketRow = {
  id: string;
  user_id: string | null;
  event_id: string;
  quantity: number;
  total_eur: number;
  purchased_at: string;
  created_at: string;
};

type VerifiedArtistRow = {
  user_id: string;
  artist_id: string;
  name: string;
  handle: string;
  specialization: string;
  setup: string;
  city: string;
  spotify_url: string;
  spotify_listeners: number;
  local_buzz: string;
  demo_title: string;
  vibe: Vibe[];
  interests: Interest[];
  fee: number;
  bio: string;
  verified_at: string;
};

type ScoutApplicationRow = {
  user_id: string;
  event_id: string;
  pitch: string;
  attached_profile: ScoutApplication["attachedProfile"];
  fit_score: number;
  scout_verdict: string;
  scout_notes: string[];
  offer_fee: number;
  status: ScoutApplicationStatus;
  counter_note: string | null;
  submitted_at: string;
};

type SlotSponsorshipRow = {
  id: string;
  event_id: string;
  business_id: string;
  brand_name: string;
  product: string;
  amount_eur: number;
  deliverable: string;
  perk_code: string;
  created_at: string;
};

function toUser(row: UserRow): UserRecord {
  const out: UserRecord = {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
  if (row.creator_id) out.creatorId = row.creator_id;
  return out;
}

function toCreatorRecord(row: CreatorRow): CreatorRecord {
  const out: CreatorRecord = {
    id: row.id,
    userId: row.user_id,
    listed: row.listed,
    name: row.name,
    handle: row.handle,
    niche: row.niche,
    city: row.city,
    country: row.country,
    platforms: row.platforms ?? [],
    followers: row.followers,
    engagement: row.engagement,
    audienceAge: row.audience_age ?? [18, 30],
    audienceInterests: row.audience_interests ?? [],
    tags: row.tags ?? [],
    vibe: row.vibe ?? [],
    fee: row.fee,
    bio: row.bio,
  };
  return out;
}

function strip(record: CreatorRecord): Creator {
  const c: Partial<CreatorRecord> = { ...record };
  delete c.userId;
  delete c.listed;
  return c as Creator;
}

function toCampaign(row: CampaignRow): SentCampaign {
  const out: SentCampaign = {
    id: row.id,
    businessId: row.business_id,
    brief: row.brief,
    campaign: row.campaign,
    creatorIds: row.creator_ids ?? [],
    createdAt: row.created_at,
    revenue: row.revenue,
  };
  if (row.demo) out.demo = true;
  return out;
}

function toOffer(row: OfferRow): SentOffer {
  const out: SentOffer = {
    id: row.id,
    campaignId: row.campaign_id,
    businessId: row.business_id,
    creatorId: row.creator_id,
    brand: row.brand,
    product: row.product,
    offer: row.offer,
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
    answeredAt: row.answered_at,
    seenByCreator: row.seen_by_creator,
    seenByBusiness: row.seen_by_business,
    post: row.post,
  };
  if (row.demo) out.demo = true;
  return out;
}

function toTicket(row: TicketRow): TicketOrder {
  return {
    id: row.id,
    eventId: row.event_id,
    quantity: row.quantity,
    totalEur: row.total_eur,
    purchasedAt: row.purchased_at,
  };
}

function toVerifiedArtist(row: VerifiedArtistRow): VerifiedArtistProfile {
  return {
    id: row.artist_id,
    name: row.name,
    handle: row.handle,
    specialization: row.specialization,
    setup: row.setup,
    city: row.city,
    spotifyUrl: row.spotify_url,
    spotifyListeners: row.spotify_listeners,
    localBuzz: row.local_buzz,
    demoTitle: row.demo_title,
    vibe: row.vibe ?? [],
    interests: row.interests ?? [],
    fee: row.fee,
    bio: row.bio,
    verifiedAt: row.verified_at,
  };
}

function toScoutApplication(row: ScoutApplicationRow): ScoutApplication {
  const out: ScoutApplication = {
    eventId: row.event_id,
    pitch: row.pitch,
    attachedProfile: row.attached_profile,
    fitScore: row.fit_score,
    scoutVerdict: row.scout_verdict,
    scoutNotes: row.scout_notes ?? [],
    offerFee: row.offer_fee,
    status: row.status,
    submittedAt: row.submitted_at,
  };
  if (row.counter_note) out.counterNote = row.counter_note;
  return out;
}

function toSlotSponsorship(row: SlotSponsorshipRow): SlotSponsorship {
  return {
    id: row.id,
    eventId: row.event_id,
    businessId: row.business_id,
    brandName: row.brand_name,
    product: row.product,
    amountEur: row.amount_eur,
    deliverable: row.deliverable,
    perkCode: row.perk_code,
    createdAt: row.created_at,
  };
}

function assertOk<T>(res: { data: T; error: { message: string } | null }, context: string): T {
  if (res.error) throw new Error(`[supabase:${context}] ${res.error.message}`);
  return res.data;
}

// ---------- One-time idempotent seeding ----------

const g = globalThis as unknown as {
  __cmSeedPromise?: Promise<void>;
  __cmDevSeedPromises?: Map<string, Promise<void>>;
};

export function ensureDevAccountSeeded(devUserId: string, devCreatorId?: string): Promise<void> {
  if (!g.__cmDevSeedPromises) g.__cmDevSeedPromises = new Map();
  const key = `${devUserId}:${devCreatorId ?? ""}`;
  const existing = g.__cmDevSeedPromises.get(key);
  if (existing) return existing;

  const promise = runDevAccountSeed(devUserId, devCreatorId).catch((err) => {
    g.__cmDevSeedPromises?.delete(key);
    throw err;
  });
  g.__cmDevSeedPromises.set(key, promise);
  return promise;
}

async function runDevAccountSeed(devUserId: string, devCreatorId?: string) {
  await ensureSeeded();
  const sb = getSupabaseAdmin();

  const [bizDemoRes, creatorDemoRes] = await Promise.all([
    sb.from("campaigns").select("id").eq("business_id", devUserId).eq("demo", true).limit(1),
    devCreatorId
      ? sb.from("offers").select("id").eq("creator_id", devCreatorId).eq("demo", true).limit(1)
      : Promise.resolve({ data: [{ id: "skip" }], error: null }),
  ]);
  const hasBizDemo = (assertOk(bizDemoRes, "dev_seed_check_biz") ?? []).length > 0;
  const hasCreatorDemo = (assertOk(creatorDemoRes, "dev_seed_check_creator") ?? []).length > 0;
  if (hasBizDemo && hasCreatorDemo) return;

  // Ensure all pretend partner businesses exist in `users`.
  const partnerUsernames = DEV_DEMO_PARTNERS.map((p) => p.username);
  const existingPartners =
    assertOk(await sb.from("users").select("id, username").in("username", partnerUsernames), "dev_seed_fetch_partners") ?? [];
  const partnerIds: Record<string, string> = {};
  for (const row of existingPartners) partnerIds[row.username] = row.id;

  const missingPartners = DEV_DEMO_PARTNERS.filter((p) => !partnerIds[p.username]);
  if (missingPartners.length > 0) {
    const businessHash = await hashPassword(SEED_BUSINESS.password);
    const now = new Date().toISOString();
    assertOk(
      await sb.from("users").upsert(
        missingPartners.map((p) => ({
          id: randomUUID(),
          username: p.username,
          password_hash: businessHash,
          role: "business" as const,
          creator_id: null,
          created_at: now,
        })),
        { onConflict: "username", ignoreDuplicates: true },
      ),
      "dev_seed_insert_partners",
    );
    const refetched =
      assertOk(await sb.from("users").select("id, username").in("username", partnerUsernames), "dev_seed_refetch_partners") ?? [];
    for (const row of refetched) partnerIds[row.username] = row.id;
  }

  // Ensure the developer's creator profile row exists and is populated so FK constraints & views work cleanly.
  if (devCreatorId) {
    const existingCreator = assertOk(
      await sb.from("creators").select("id, listed, followers").eq("id", devCreatorId).maybeSingle(),
      "dev_seed_check_dev_creator",
    );
    if (!existingCreator) {
      assertOk(
        await sb.from("creators").insert({
          id: devCreatorId,
          user_id: devUserId,
          listed: true,
          name: "Regele STN",
          handle: "@regelestn",
          niche: "Live music & culture",
          city: "Bucharest",
          country: "Romania",
          platforms: ["tiktok", "instagram", "youtube"],
          followers: 125000,
          engagement: 7.4,
          audience_age: [18, 30],
          audience_interests: ["music", "pop", "festivals"],
          tags: ["music", "pop", "festivals"],
          vibe: ["authentic", "energetic", "bold"],
          fee: 750,
          bio: "Live music creator and producer based in Bucharest.",
          photo: null,
        }),
        "dev_seed_insert_dev_creator",
      );
    } else if (!existingCreator.listed || !existingCreator.followers) {
      assertOk(
        await sb
          .from("creators")
          .update({
            listed: true,
            name: "Regele STN",
            handle: "@regelestn",
            niche: "Live music & culture",
            city: "Bucharest",
            country: "Romania",
            platforms: ["tiktok", "instagram", "youtube"],
            followers: 125000,
            engagement: 7.4,
            audience_age: [18, 30],
            audience_interests: ["music", "pop", "festivals"],
            tags: ["music", "pop", "festivals"],
            vibe: ["authentic", "energetic", "bold"],
            fee: 750,
            bio: "Live music creator and producer based in Bucharest.",
          })
          .eq("id", devCreatorId),
        "dev_seed_update_dev_creator",
      );
    }
  }

  const { businessSide, creatorSide } = buildDevDemoHistory(devUserId, devCreatorId ?? "u-dev-regele", partnerIds);

  const campaignsToInsert = [
    ...(hasBizDemo ? [] : businessSide.campaigns),
    ...(hasCreatorDemo || !devCreatorId ? [] : creatorSide.campaigns),
  ];
  const offersToInsert = [
    ...(hasBizDemo ? [] : businessSide.offers),
    ...(hasCreatorDemo || !devCreatorId ? [] : creatorSide.offers),
  ];

  if (campaignsToInsert.length > 0) {
    assertOk(
      await sb.from("campaigns").insert(
        campaignsToInsert.map((c) => ({
          id: c.id,
          business_id: c.businessId,
          brief: c.brief,
          campaign: c.campaign,
          creator_ids: c.creatorIds,
          created_at: c.createdAt,
          revenue: c.revenue,
          demo: true,
        })),
      ),
      "dev_seed_campaigns",
    );
  }

  if (offersToInsert.length > 0) {
    assertOk(
      await sb.from("offers").insert(
        offersToInsert.map((o) => ({
          id: o.id,
          campaign_id: o.campaignId,
          business_id: o.businessId,
          creator_id: o.creatorId,
          brand: o.brand,
          product: o.product,
          offer: o.offer,
          status: o.status,
          note: o.note,
          created_at: o.createdAt,
          answered_at: o.answeredAt,
          seen_by_creator: o.seenByCreator,
          seen_by_business: o.seenByBusiness,
          post: o.post,
          demo: true,
        })),
      ),
      "dev_seed_offers",
    );
  }
}

export function ensureSeeded(): Promise<void> {
  if (!g.__cmSeedPromise) {
    g.__cmSeedPromise = runSeed().catch((err) => {
      g.__cmSeedPromise = undefined;
      throw err;
    });
  }
  return g.__cmSeedPromise;
}

async function runSeed() {
  const sb = getSupabaseAdmin();
  const metaRes = await sb.from("app_meta").select("value").eq("key", "db_version").maybeSingle();
  const meta = assertOk(metaRes, "check_db_version");
  if (meta && Number(meta.value) >= DB_VERSION) return;

  const now = new Date().toISOString();
  const existingUsers = assertOk(await sb.from("users").select("id, username"), "seed_fetch_users") ?? [];
  const byUsername = new Map(existingUsers.map((u) => [u.username, u.id]));

  const creatorHash = await hashPassword(SEED_CREATOR_PASSWORD);
  const businessHash = await hashPassword(SEED_BUSINESS.password);

  const creatorUsersToInsert: UserRow[] = [];
  // Leaves `photo` out, so seeding again never undoes a character someone made.
  const creatorRowsToUpsert: Omit<CreatorRow, "photo">[] = [];

  for (const c of CREATORS) {
    const uname = seedUsername(c.name);
    let userId = byUsername.get(uname);
    if (!userId) {
      userId = randomUUID();
      byUsername.set(uname, userId);
      creatorUsersToInsert.push({
        id: userId,
        username: uname,
        password_hash: creatorHash,
        role: "creator",
        creator_id: c.id,
        created_at: now,
      });
    }
    creatorRowsToUpsert.push({
      id: c.id,
      user_id: userId,
      listed: true,
      name: c.name,
      handle: c.handle,
      niche: c.niche,
      city: c.city,
      country: c.country,
      platforms: c.platforms,
      followers: c.followers,
      engagement: c.engagement,
      audience_age: c.audienceAge,
      audience_interests: c.audienceInterests,
      tags: c.tags,
      vibe: c.vibe,
      fee: c.fee,
      bio: c.bio,
    });
  }

  const businessUsersToInsert: UserRow[] = [];
  for (const biz of DEMO_BUSINESSES) {
    let userId = byUsername.get(biz.username);
    if (!userId) {
      userId = randomUUID();
      byUsername.set(biz.username, userId);
      businessUsersToInsert.push({
        id: userId,
        username: biz.username,
        password_hash: businessHash,
        role: "business",
        creator_id: null,
        created_at: now,
      });
    }
  }

  const allNewUsers = [...creatorUsersToInsert, ...businessUsersToInsert];
  if (allNewUsers.length > 0) {
    assertOk(await sb.from("users").upsert(allNewUsers, { onConflict: "username", ignoreDuplicates: true }), "seed_users");
  }

  const finalUsers = assertOk(await sb.from("users").select("id, username"), "seed_refetch_users") ?? [];
  const finalByUsername = new Map(finalUsers.map((u) => [u.username, u.id]));

  const resolvedCreators = creatorRowsToUpsert.map((row) => ({
    ...row,
    user_id: finalByUsername.get(seedUsername(row.name)) ?? row.user_id,
  }));
  assertOk(await sb.from("creators").upsert(resolvedCreators, { onConflict: "id" }), "seed_creators");

  assertOk(await sb.from("offers").delete().eq("demo", true), "seed_clear_demo_offers");
  assertOk(await sb.from("campaigns").delete().eq("demo", true), "seed_clear_demo_campaigns");

  const resolvedBizIds = DEMO_BUSINESSES.map((b) => finalByUsername.get(b.username) ?? "");
  const history = buildHistory(resolvedBizIds);

  if (history.campaigns.length > 0) {
    assertOk(
      await sb.from("campaigns").insert(
        history.campaigns.map((c) => ({
          id: c.id,
          business_id: c.businessId,
          brief: c.brief,
          campaign: c.campaign,
          creator_ids: c.creatorIds,
          created_at: c.createdAt,
          revenue: c.revenue,
          demo: true,
        })),
      ),
      "seed_campaigns",
    );
  }

  if (history.offers.length > 0) {
    assertOk(
      await sb.from("offers").insert(
        history.offers.map((o) => ({
          id: o.id,
          campaign_id: o.campaignId,
          business_id: o.businessId,
          creator_id: o.creatorId,
          brand: o.brand,
          product: o.product,
          offer: o.offer,
          status: o.status,
          note: o.note,
          created_at: o.createdAt,
          answered_at: o.answeredAt,
          seen_by_creator: o.seenByCreator,
          seen_by_business: o.seenByBusiness,
          post: o.post,
          demo: true,
        })),
      ),
      "seed_offers",
    );
  }

  assertOk(await sb.from("app_meta").upsert({ key: "db_version", value: String(DB_VERSION) }, { onConflict: "key" }), "seed_set_version");
}

// ---------- Users ----------

export async function findUserByUsername(username: string): Promise<UserRecord | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(await sb.from("users").select("*").eq("username", username).maybeSingle(), "findUserByUsername");
  return row ? toUser(row as UserRow) : null;
}

export async function findUserById(id: string): Promise<UserRecord | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(await sb.from("users").select("*").eq("id", id).maybeSingle(), "findUserById");
  return row ? toUser(row as UserRow) : null;
}

/** Creates the user, and for creators an empty unlisted profile. Returns null if the name is taken. */
export async function createUser(username: string, passwordHash: string, role: Role): Promise<UserRecord | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();

  const existing = assertOk(await sb.from("users").select("id").eq("username", username).maybeSingle(), "createUser_check");
  if (existing) return null;

  const userId = randomUUID();
  const createdAt = new Date().toISOString();
  let creatorId: string | undefined;

  if (role === "creator") {
    creatorId = `u-${username.replace(/[^a-z0-9]+/g, "-")}`;
    for (let i = 0; i < 10; i++) {
      const taken = assertOk(await sb.from("creators").select("id").eq("id", creatorId).maybeSingle(), "createUser_check_creator");
      if (!taken) break;
      creatorId += "-x";
    }
  }

  const { data: inserted, error } = await sb
    .from("users")
    .insert({
      id: userId,
      username,
      password_hash: passwordHash,
      role,
      creator_id: creatorId ?? null,
      created_at: createdAt,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") return null;
    throw new Error(`[supabase:createUser] ${error.message}`);
  }

  if (role === "creator" && creatorId) {
    assertOk(
      await sb.from("creators").insert({
        id: creatorId,
        user_id: userId,
        listed: false,
        name: username,
        handle: `@${username}`,
        niche: "",
        city: "",
        country: "Romania",
        platforms: [],
        followers: 0,
        engagement: 0,
        audience_age: [18, 30],
        audience_interests: [],
        tags: [],
        vibe: [],
        fee: 0,
        bio: "",
        photo: null,
      }),
      "createUser_creator",
    );
  }

  return toUser(inserted as UserRow);
}

// ---------- Sessions ----------

export async function createSession(tokenHash: string, userId: string, expiresAt: Date): Promise<void> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  await sb.from("sessions").delete().lt("expires_at", new Date().toISOString());
  assertOk(
    await sb.from("sessions").insert({
      token_hash: tokenHash,
      user_id: userId,
      expires_at: expiresAt.toISOString(),
    }),
    "createSession",
  );
}

export async function findSession(tokenHash: string): Promise<SessionRecord | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(await sb.from("sessions").select("*").eq("token_hash", tokenHash).maybeSingle(), "findSession");
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) return null;
  return { tokenHash: row.token_hash, userId: row.user_id, expiresAt: row.expires_at };
}

export async function deleteSession(tokenHash: string): Promise<void> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  assertOk(await sb.from("sessions").delete().eq("token_hash", tokenHash), "deleteSession");
}

// ---------- Creators ----------

export async function listListedCreators(): Promise<Creator[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows = assertOk(await sb.from("creators").select("*").eq("listed", true), "listListedCreators") ?? [];
  return (rows as CreatorRow[]).map((r) => strip(toCreatorRecord(r)));
}

export async function getCreator(id: string): Promise<Creator | null> {
  const rec = await getCreatorRecord(id);
  return rec ? strip(rec) : null;
}

export async function getCreatorRecord(id: string): Promise<CreatorRecord | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(await sb.from("creators").select("*").eq("id", id).maybeSingle(), "getCreatorRecord");
  return row ? toCreatorRecord(row as CreatorRow) : null;
}

export async function getCreators(ids: string[]): Promise<Creator[]> {
  if (ids.length === 0) return [];
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows = assertOk(await sb.from("creators").select("*").in("id", ids), "getCreators") ?? [];
  const byId = new Map((rows as CreatorRow[]).map((r) => [r.id, strip(toCreatorRecord(r))]));
  return ids.flatMap((id) => {
    const found = byId.get(id);
    return found ? [found] : [];
  });
}

export async function updateCreatorProfile(id: string, profile: Omit<Creator, "id">): Promise<Creator | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb
      .from("creators")
      .update({
        listed: true,
        name: profile.name,
        handle: profile.handle,
        niche: profile.niche,
        city: profile.city,
        country: profile.country,
        platforms: profile.platforms,
        followers: profile.followers,
        engagement: profile.engagement,
        audience_age: profile.audienceAge,
        audience_interests: profile.audienceInterests,
        tags: profile.tags,
        vibe: profile.vibe,
        fee: profile.fee,
        bio: profile.bio,
      })
      .eq("id", id)
      .select("*")
      .maybeSingle(),
    "updateCreatorProfile",
  );
  return row ? strip(toCreatorRecord(row as CreatorRow)) : null;
}

/** Characters creators made themselves, by creator id: everyone businesses can see, plus the one asking. */
export async function listLooks(ownId?: string): Promise<Record<string, Look>> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows = assertOk(await sb.from("creators").select("id, listed, photo").not("photo", "is", null), "listLooks") ?? [];
  const looks: Record<string, Look> = {};
  for (const row of rows as Pick<CreatorRow, "id" | "listed" | "photo">[]) {
    if (!row.photo || (!row.listed && row.id !== ownId)) continue;
    try {
      looks[row.id] = LookSchema.parse(JSON.parse(row.photo));
    } catch {
      // Not a character we can draw: they keep the one they started with.
    }
  }
  return looks;
}

/** Saves a creator's character. False if there is no such creator. */
export async function saveLook(id: string, look: Look): Promise<boolean> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb.from("creators").update({ photo: JSON.stringify(look) }).eq("id", id).select("id").maybeSingle(),
    "saveLook",
  );
  return Boolean(row);
}

// ---------- Campaigns and offers ----------

export async function createCampaign(
  campaign: Omit<SentCampaign, "id" | "createdAt">,
  offers: Omit<SentOffer, "id" | "campaignId" | "createdAt">[],
): Promise<SentCampaign> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  const row = assertOk(
    await sb
      .from("campaigns")
      .insert({
        id,
        business_id: campaign.businessId,
        brief: campaign.brief,
        campaign: campaign.campaign,
        creator_ids: campaign.creatorIds,
        created_at: createdAt,
        revenue: campaign.revenue,
        demo: Boolean(campaign.demo),
      })
      .select("*")
      .single(),
    "createCampaign",
  );

  if (offers.length > 0) {
    assertOk(
      await sb.from("offers").insert(
        offers.map((o) => ({
          id: randomUUID(),
          campaign_id: id,
          business_id: o.businessId,
          creator_id: o.creatorId,
          brand: o.brand,
          product: o.product,
          offer: o.offer,
          status: o.status,
          note: o.note,
          created_at: createdAt,
          answered_at: o.answeredAt,
          seen_by_creator: o.seenByCreator,
          seen_by_business: o.seenByBusiness,
          post: o.post,
          demo: Boolean(o.demo),
        })),
      ),
      "createCampaign_offers",
    );
  }

  return toCampaign(row as CampaignRow);
}

export async function listCampaignsForBusiness(businessId: string) {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const [campaignsRes, offersRes] = await Promise.all([
    sb.from("campaigns").select("*").eq("business_id", businessId).order("created_at", { ascending: false }),
    sb.from("offers").select("*").eq("business_id", businessId),
  ]);
  const campaigns = (assertOk(campaignsRes, "listCampaigns") ?? []).map((r) => toCampaign(r as CampaignRow));
  const offers = (assertOk(offersRes, "listCampaignOffers") ?? []).map((r) => toOffer(r as OfferRow));
  return campaigns.map((c) => ({ ...c, offers: offers.filter((o) => o.campaignId === c.id) }));
}

export async function getCampaignForBusiness(id: string, businessId: string) {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb.from("campaigns").select("*").eq("id", id).eq("business_id", businessId).maybeSingle(),
    "getCampaignForBusiness",
  );
  if (!row) return null;
  const campaign = toCampaign(row as CampaignRow);
  const offersRows = assertOk(await sb.from("offers").select("*").eq("campaign_id", id), "getCampaignOffers") ?? [];
  const offers = (offersRows as OfferRow[]).map(toOffer);
  const creators = await getCreators(campaign.creatorIds);
  return { ...campaign, offers, creators };
}

export async function markAnswersSeen(campaignId: string, businessId: string): Promise<void> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  assertOk(
    await sb
      .from("offers")
      .update({ seen_by_business: true })
      .eq("campaign_id", campaignId)
      .eq("business_id", businessId)
      .not("answered_at", "is", null),
    "markAnswersSeen",
  );
}

export async function listOffersForCreator(creatorId: string): Promise<SentOffer[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(
      await sb.from("offers").select("*").eq("creator_id", creatorId).order("created_at", { ascending: false }),
      "listOffersForCreator",
    ) ?? [];
  return (rows as OfferRow[]).map(toOffer);
}

export async function openOfferForCreator(id: string, creatorId: string): Promise<SentOffer | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb
      .from("offers")
      .update({ seen_by_creator: true })
      .eq("id", id)
      .eq("creator_id", creatorId)
      .select("*")
      .maybeSingle(),
    "openOfferForCreator",
  );
  return row ? toOffer(row as OfferRow) : null;
}

export async function answerOffer(
  id: string,
  creatorId: string,
  status: OfferStatus,
  note: string,
): Promise<SentOffer | null | "posted"> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const existing = assertOk(
    await sb.from("offers").select("*").eq("id", id).eq("creator_id", creatorId).maybeSingle(),
    "answerOffer_fetch",
  );
  if (!existing) return null;
  if ((existing as OfferRow).post) return "posted";

  const updated = assertOk(
    await sb
      .from("offers")
      .update({
        status,
        note: status === "suggested" ? note : "",
        answered_at: status === "pending" ? null : new Date().toISOString(),
        seen_by_business: false,
      })
      .eq("id", id)
      .eq("creator_id", creatorId)
      .select("*")
      .single(),
    "answerOffer_update",
  );
  return toOffer(updated as OfferRow);
}

export async function recordPost(
  id: string,
  creatorId: string,
  post: { platform: Platform; url: string; views: number },
): Promise<SentOffer | null | "not-accepted"> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const existing = assertOk(
    await sb.from("offers").select("*").eq("id", id).eq("creator_id", creatorId).maybeSingle(),
    "recordPost_fetch",
  );
  if (!existing) return null;
  const current = existing as OfferRow;
  if (current.status !== "accepted") return "not-accepted";

  const now = new Date().toISOString();
  const nextPost: Post = { ...post, postedAt: current.post?.postedAt ?? now, viewsUpdatedAt: now };

  const updated = assertOk(
    await sb
      .from("offers")
      .update({ post: nextPost })
      .eq("id", id)
      .eq("creator_id", creatorId)
      .select("*")
      .single(),
    "recordPost_update",
  );
  return toOffer(updated as OfferRow);
}

export async function setCampaignRevenue(id: string, businessId: string, revenue: number | null): Promise<SentCampaign | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const updated = assertOk(
    await sb
      .from("campaigns")
      .update({ revenue })
      .eq("id", id)
      .eq("business_id", businessId)
      .select("*")
      .maybeSingle(),
    "setCampaignRevenue",
  );
  return updated ? toCampaign(updated as CampaignRow) : null;
}

export async function businessActivity(businessId: string) {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const [campaignsRes, offersRes] = await Promise.all([
    sb.from("campaigns").select("*").eq("business_id", businessId),
    sb.from("offers").select("*").eq("business_id", businessId),
  ]);
  const campaigns = (assertOk(campaignsRes, "businessActivity_campaigns") ?? []).map((r) => toCampaign(r as CampaignRow));
  const offers = (assertOk(offersRes, "businessActivity_offers") ?? []).map((r) => toOffer(r as OfferRow));
  const creatorIds = [...new Set(offers.map((o) => o.creatorId))];
  const creators = await getCreators(creatorIds);
  return { campaigns, offers, creators };
}

export async function creatorActivity(creatorId: string) {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows = assertOk(await sb.from("offers").select("*").eq("creator_id", creatorId), "creatorActivity") ?? [];
  return { offers: (rows as OfferRow[]).map(toOffer) };
}

export async function unreadCount(user: { id: string; role: Role; creatorId?: string }): Promise<number> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  if (user.role === "creator") {
    if (!user.creatorId) return 0;
    const { count, error } = await sb
      .from("offers")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", user.creatorId)
      .eq("seen_by_creator", false);
    if (error) throw new Error(`[supabase:unreadCount_creator] ${error.message}`);
    return count ?? 0;
  }
  const { count, error } = await sb
    .from("offers")
    .select("id", { count: "exact", head: true })
    .eq("business_id", user.id)
    .not("answered_at", "is", null)
    .eq("seen_by_business", false);
  if (error) throw new Error(`[supabase:unreadCount_business] ${error.message}`);
  return count ?? 0;
}

// ---------- Brief submissions ----------

export async function saveBriefSubmission(
  businessId: string,
  rawText: string,
  parsedBrief: Brief,
  source: string,
): Promise<void> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  assertOk(
    await sb.from("brief_submissions").insert({
      business_id: businessId,
      raw_text: rawText,
      parsed_brief: parsedBrief,
      source,
    }),
    "saveBriefSubmission",
  );
}

// ---------- Event ticket orders ----------

export async function listTicketOrders(userId?: string | null): Promise<TicketOrder[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  if (!userId) return [];
  const rows =
    assertOk(
      await sb.from("ticket_orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      "listTicketOrders",
    ) ?? [];
  return (rows as TicketRow[]).map(toTicket);
}

export async function getEventTicketCounts(): Promise<Record<string, number>> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows = assertOk(await sb.from("ticket_orders").select("event_id, quantity"), "getEventTicketCounts") ?? [];
  const counts: Record<string, number> = {};
  for (const r of rows as { event_id: string; quantity: number }[]) {
    counts[r.event_id] = (counts[r.event_id] ?? 0) + r.quantity;
  }
  return counts;
}

export async function createTicketOrder(input: {
  userId?: string | null;
  eventId: string;
  quantity: number;
  priceEur: number;
}): Promise<TicketOrder> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const id = `TKT-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  const purchasedAt = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const row = assertOk(
    await sb
      .from("ticket_orders")
      .insert({
        id,
        user_id: input.userId ?? null,
        event_id: input.eventId,
        quantity: input.quantity,
        total_eur: input.quantity * input.priceEur,
        purchased_at: purchasedAt,
      })
      .select("*")
      .single(),
    "createTicketOrder",
  );
  return toTicket(row as TicketRow);
}

// ---------- Artist verification ----------

export async function getVerifiedArtist(userId: string): Promise<VerifiedArtistProfile | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(await sb.from("verified_artists").select("*").eq("user_id", userId).maybeSingle(), "getVerifiedArtist");
  return row ? toVerifiedArtist(row as VerifiedArtistRow) : null;
}

export async function listVerifiedArtists(): Promise<VerifiedArtistProfile[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(await sb.from("verified_artists").select("*").order("created_at", { ascending: false }), "listVerifiedArtists") ?? [];
  return (rows as VerifiedArtistRow[]).map(toVerifiedArtist);
}

export async function upsertVerifiedArtist(userId: string, profile: VerifiedArtistProfile): Promise<VerifiedArtistProfile> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb
      .from("verified_artists")
      .upsert(
        {
          user_id: userId,
          artist_id: profile.id,
          name: profile.name,
          handle: profile.handle,
          specialization: profile.specialization,
          setup: profile.setup,
          city: profile.city,
          spotify_url: profile.spotifyUrl,
          spotify_listeners: profile.spotifyListeners,
          local_buzz: profile.localBuzz,
          demo_title: profile.demoTitle,
          vibe: profile.vibe,
          interests: profile.interests,
          fee: profile.fee,
          bio: profile.bio,
          verified_at: profile.verifiedAt,
        },
        { onConflict: "user_id" },
      )
      .select("*")
      .single(),
    "upsertVerifiedArtist",
  );
  return toVerifiedArtist(row as VerifiedArtistRow);
}

// ---------- Scout applications & confirmed opening acts ----------

export async function listScoutApplications(userId: string): Promise<ScoutApplication[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(
      await sb.from("scout_applications").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      "listScoutApplications",
    ) ?? [];
  return (rows as ScoutApplicationRow[]).map(toScoutApplication);
}

export async function upsertScoutApplication(userId: string, app: ScoutApplication): Promise<ScoutApplication> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb
      .from("scout_applications")
      .upsert(
        {
          user_id: userId,
          event_id: app.eventId,
          pitch: app.pitch,
          attached_profile: app.attachedProfile,
          fit_score: app.fitScore,
          scout_verdict: app.scoutVerdict,
          scout_notes: app.scoutNotes,
          offer_fee: app.offerFee,
          status: app.status,
          counter_note: app.counterNote ?? null,
          submitted_at: app.submittedAt,
        },
        { onConflict: "user_id,event_id" },
      )
      .select("*")
      .single(),
    "upsertScoutApplication",
  );
  return toScoutApplication(row as ScoutApplicationRow);
}

export async function updateScoutApplicationStatus(
  userId: string,
  eventId: string,
  status: ScoutApplicationStatus,
  counterNote?: string,
): Promise<ScoutApplication | null> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb
      .from("scout_applications")
      .update({
        status,
        counter_note: status === "suggested" ? (counterNote?.trim() ?? null) : null,
      })
      .eq("user_id", userId)
      .eq("event_id", eventId)
      .select("*")
      .maybeSingle(),
    "updateScoutApplicationStatus",
  );
  return row ? toScoutApplication(row as ScoutApplicationRow) : null;
}

export type ConfirmedOpener = {
  id: string;
  name: string;
  specialization: string;
  confirmedAt: string;
};

const CONFIRMED_OPENERS_KEY = "confirmed_openers";

export async function getConfirmedOpeners(): Promise<Record<string, ConfirmedOpener>> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const row = assertOk(
    await sb.from("app_meta").select("value").eq("key", CONFIRMED_OPENERS_KEY).maybeSingle(),
    "getConfirmedOpeners",
  ) as { value: string } | null;
  if (!row?.value) return {};
  try {
    const parsed = JSON.parse(row.value);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, ConfirmedOpener>) : {};
  } catch {
    return {};
  }
}

export async function confirmOpeningAct(
  eventId: string,
  opener: { id: string; name: string; specialization: string },
): Promise<ConfirmedOpener> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const current = await getConfirmedOpeners();
  const entry: ConfirmedOpener = {
    id: opener.id,
    name: opener.name,
    specialization: opener.specialization,
    confirmedAt: new Date().toISOString(),
  };
  current[eventId] = entry;
  assertOk(
    await sb
      .from("app_meta")
      .upsert({ key: CONFIRMED_OPENERS_KEY, value: JSON.stringify(current) }, { onConflict: "key" }),
    "confirmOpeningAct_meta",
  );
  if (opener.id.startsWith("studio-")) {
    const userId = opener.id.slice("studio-".length);
    await sb
      .from("scout_applications")
      .update({ status: "accepted" })
      .eq("user_id", userId)
      .eq("event_id", eventId);
  }
  return entry;
}

export async function clearConfirmedOpeningAct(eventId: string): Promise<void> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const current = await getConfirmedOpeners();
  const prev = current[eventId];
  if (!prev) return;
  delete current[eventId];
  assertOk(
    await sb
      .from("app_meta")
      .upsert({ key: CONFIRMED_OPENERS_KEY, value: JSON.stringify(current) }, { onConflict: "key" }),
    "clearConfirmedOpeningAct_meta",
  );
  if (prev.id.startsWith("studio-")) {
    const userId = prev.id.slice("studio-".length);
    await sb
      .from("scout_applications")
      .update({ status: "requested" })
      .eq("user_id", userId)
      .eq("event_id", eventId);
  }
}

export type DevScoutPitch = {
  nomineeId: string;
  userId: string;
  eventId: string;
  pitch: string;
  fitScore: number;
  scoutVerdict: string;
  status: ScoutApplicationStatus;
  submittedAt: string;
  attachedProfile: ScoutApplication["attachedProfile"];
};

export async function listAllScoutPitchesByEvent(): Promise<Record<string, DevScoutPitch[]>> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(
      await sb
        .from("scout_applications")
        .select("user_id, event_id, pitch, fit_score, scout_verdict, status, submitted_at, attached_profile")
        .neq("status", "declined")
        .order("created_at", { ascending: false }),
      "listAllScoutPitchesByEvent",
    ) ?? [];
  const out: Record<string, DevScoutPitch[]> = {};
  for (const r of rows as {
    user_id: string;
    event_id: string;
    pitch: string;
    fit_score: number;
    scout_verdict: string;
    status: ScoutApplicationStatus;
    submitted_at: string;
    attached_profile: ScoutApplication["attachedProfile"];
  }[]) {
    const list = (out[r.event_id] ??= []);
    list.push({
      nomineeId: `studio-${r.user_id}`,
      userId: r.user_id,
      eventId: r.event_id,
      pitch: r.pitch,
      fitScore: r.fit_score,
      scoutVerdict: r.scout_verdict,
      status: r.status,
      submittedAt: r.submitted_at,
      attachedProfile: r.attached_profile,
    });
  }
  return out;
}

export async function listAcceptedOpeningActs(): Promise<
  Record<string, { id: string; name: string; specialization: string }[]>
> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const [rows, confirmed] = await Promise.all([
    sb.from("scout_applications").select("user_id, event_id, attached_profile").eq("status", "accepted"),
    getConfirmedOpeners(),
  ]);
  const acceptedRows = assertOk(rows, "listAcceptedOpeningActs") ?? [];
  const out: Record<string, { id: string; name: string; specialization: string }[]> = {};
  for (const [eventId, entry] of Object.entries(confirmed)) {
    out[eventId] = [{ id: entry.id, name: entry.name, specialization: entry.specialization }];
  }
  for (const r of acceptedRows as { user_id: string; event_id: string; attached_profile: ScoutApplication["attachedProfile"] }[]) {
    const list = (out[r.event_id] ??= []);
    const studioId = `studio-${r.user_id}`;
    if (!list.some((x) => x.id === r.user_id || x.id === studioId || x.name.toLowerCase() === r.attached_profile.name.toLowerCase())) {
      list.push({
        id: r.user_id,
        name: r.attached_profile.name,
        specialization: r.attached_profile.specialization,
      });
    }
  }
  return out;
}

// ---------- Concert opening-slot sponsorships ----------

export async function listSlotSponsorships(): Promise<SlotSponsorship[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(
      await sb.from("slot_sponsorships").select("*").order("created_at", { ascending: false }),
      "listSlotSponsorships",
    ) ?? [];
  return (rows as SlotSponsorshipRow[]).map(toSlotSponsorship);
}

export async function upsertSlotSponsorship(
  input: Omit<SlotSponsorship, "id" | "createdAt">,
): Promise<SlotSponsorship | "taken"> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const existing = assertOk(
    await sb.from("slot_sponsorships").select("business_id").eq("event_id", input.eventId).maybeSingle(),
    "upsertSlotSponsorship_check",
  );
  if (existing && (existing as { business_id: string }).business_id !== input.businessId) {
    return "taken";
  }

  const row = assertOk(
    await sb
      .from("slot_sponsorships")
      .upsert(
        {
          event_id: input.eventId,
          business_id: input.businessId,
          brand_name: input.brandName,
          product: input.product,
          amount_eur: input.amountEur,
          deliverable: input.deliverable,
          perk_code: input.perkCode,
        },
        { onConflict: "event_id" },
      )
      .select("*")
      .single(),
    "upsertSlotSponsorship",
  );
  return toSlotSponsorship(row as SlotSponsorshipRow);
}

export async function deleteSlotSponsorship(eventId: string, businessId: string): Promise<boolean> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(
      await sb
        .from("slot_sponsorships")
        .delete()
        .eq("event_id", eventId)
        .eq("business_id", businessId)
        .select("id"),
      "deleteSlotSponsorship",
    ) ?? [];
  return rows.length > 0;
}

// ---------- Ticket-backed "Vote Your Opener" (fan signal for organizer/scout) ----------

export async function listStudioNomineesByEvent(): Promise<Record<string, Omit<OpenerNominee, "votes">[]>> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows =
    assertOk(
      await sb.from("scout_applications").select("user_id, event_id, attached_profile, status").neq("status", "declined"),
      "listStudioNomineesByEvent",
    ) ?? [];

  const out: Record<string, Omit<OpenerNominee, "votes">[]> = {};
  for (const r of rows as {
    user_id: string;
    event_id: string;
    attached_profile: ScoutApplication["attachedProfile"];
  }[]) {
    const list = (out[r.event_id] ??= []);
    const id = `studio-${r.user_id}`;
    if (!list.some((x) => x.id === id)) {
      list.push({
        id,
        eventId: r.event_id,
        name: r.attached_profile.name,
        handle: r.attached_profile.handle,
        specialization: r.attached_profile.specialization,
        city: r.attached_profile.city,
        fromStudio: true,
      });
    }
  }
  return out;
}

export async function getOpenerVoteCounts(): Promise<{
  byEventAndNominee: Record<string, Record<string, number>>;
  totalVotes: number;
}> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const rows = assertOk(await sb.from("opener_votes").select("event_id, nominee_id"), "getOpenerVoteCounts") ?? [];
  const byEventAndNominee: Record<string, Record<string, number>> = {};
  let totalVotes = 0;
  for (const r of rows as { event_id: string; nominee_id: string }[]) {
    const map = (byEventAndNominee[r.event_id] ??= {});
    map[r.nominee_id] = (map[r.nominee_id] ?? 0) + 1;
    totalVotes += 1;
  }
  return { byEventAndNominee, totalVotes };
}

export async function castOpenerVote(input: {
  eventId: string;
  ticketId: string;
  nomineeId: string;
  nomineeName: string;
}): Promise<{ ok: true } | { error: string; status: number }> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();

  const ticket = assertOk(
    await sb.from("ticket_orders").select("id, event_id").eq("id", input.ticketId).maybeSingle(),
    "castOpenerVote_verifyTicket",
  );
  if (!ticket) {
    return { error: "Ticket code not found. Buy a ticket for this show first.", status: 403 };
  }
  if ((ticket as { event_id: string }).event_id !== input.eventId) {
    return { error: "That ticket belongs to a different concert.", status: 403 };
  }

  assertOk(
    await sb.from("opener_votes").upsert(
      {
        event_id: input.eventId,
        ticket_id: input.ticketId,
        nominee_id: input.nomineeId,
        nominee_name: input.nomineeName,
      },
      { onConflict: "ticket_id" },
    ),
    "castOpenerVote_upsert",
  );

  return { ok: true };
}

// ---------- Creator Verification Requests (AI Pre-Check + Developer Manual Approval) ----------

type VerificationRequestRow = {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  artist_name: string;
  handle: string;
  specialization: string;
  setup: string;
  city: string;
  spotify_url: string;
  spotify_listeners: number;
  fee: number;
  local_buzz: string;
  demo_title: string;
  bio: string;
  vibe: Vibe[];
  interests: Interest[];
  bot_report: VerificationRequest["botReport"];
  status: VerificationRequestStatus;
  created_at: string;
  reviewed_at: string | null;
};

/** Leaves the password hash behind: this is what the API sends to the browser. */
function toVerificationRequest(row: VerificationRequestRow): VerificationRequest {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    artistName: row.artist_name,
    handle: row.handle,
    specialization: row.specialization,
    setup: row.setup,
    city: row.city,
    spotifyUrl: row.spotify_url,
    spotifyListeners: row.spotify_listeners,
    fee: row.fee,
    localBuzz: row.local_buzz,
    demoTitle: row.demo_title,
    bio: row.bio,
    vibe: row.vibe,
    interests: row.interests,
    botReport: row.bot_report,
    status: row.status,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  };
}

function toVerificationRow(r: VerificationRequestRecord): VerificationRequestRow {
  return {
    id: r.id,
    username: r.username,
    email: r.email,
    password_hash: r.passwordHash,
    artist_name: r.artistName,
    handle: r.handle,
    specialization: r.specialization,
    setup: r.setup,
    city: r.city,
    spotify_url: r.spotifyUrl,
    spotify_listeners: r.spotifyListeners,
    fee: r.fee,
    local_buzz: r.localBuzz,
    demo_title: r.demoTitle,
    bio: r.bio,
    vibe: r.vibe,
    interests: r.interests,
    bot_report: r.botReport,
    status: r.status,
    created_at: r.createdAt,
    reviewed_at: r.reviewedAt,
  };
}

/** One example request, so the review queue is never empty in a demo. */
async function exampleVerificationRequest(): Promise<VerificationRequestRecord> {
  const hash = await hashPassword(SEED_CREATOR_PASSWORD);
  const s1: VerificationInput = {
    artistName: "Selly & Global Records",
    handle: "@selly.global",
    specialization: "Pop & hip-hop stage production, viral music collabs",
    setup: "4-piece band",
    city: "Bucharest",
    spotifyUrl: "https://open.spotify.com/artist/selly-global-records",
    spotifyListeners: 94000,
    fee: 1200,
    localBuzz: "Headline student festivals & major Romanian YouTube music releases",
    demoTitle: "Bucharest Nights (Live Studio Cut)",
    bio: "High-energy live pop & rap collective bringing massive Gen-Z turnout.",
    vibe: ["energetic", "bold", "authentic"],
    interests: ["music", "pop", "hiphop", "festivals"],
  };
  return {
    id: "vr-seed-selly",
    username: "selly.global",
    email: "booking@sellyglobal.demo",
    ...s1,
    botReport: runBotVerification(s1),
    status: "pending",
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    reviewedAt: null,
    passwordHash: hash,
  };
}

export async function listVerificationRequests(): Promise<VerificationRequest[]> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const load = async () =>
    (assertOk(
      await sb.from("verification_requests").select("*").order("created_at", { ascending: false }),
      "listVerificationRequests",
    ) ?? []) as VerificationRequestRow[];

  let rows = await load();
  if (rows.length === 0) {
    assertOk(
      await sb
        .from("verification_requests")
        .upsert(toVerificationRow(await exampleVerificationRequest()), { onConflict: "id", ignoreDuplicates: true }),
      "listVerificationRequests_example",
    );
    rows = await load();
  }
  return rows.map(toVerificationRequest);
}

export async function createVerificationRequest(
  data: VerificationInput & { username: string; email: string; passwordHash: string },
): Promise<{ request?: VerificationRequest; error?: string }> {
  const existingUser = await findUserByUsername(data.username);
  if (existingUser) {
    return { error: "That username is already taken. Try another." };
  }
  const req: VerificationRequestRecord = {
    id: `vr-${randomUUID().slice(0, 8)}`,
    username: data.username,
    email: data.email,
    artistName: data.artistName,
    handle: data.handle,
    specialization: data.specialization,
    setup: data.setup,
    city: data.city,
    spotifyUrl: data.spotifyUrl,
    spotifyListeners: data.spotifyListeners,
    fee: data.fee,
    localBuzz: data.localBuzz,
    demoTitle: data.demoTitle,
    bio: data.bio,
    vibe: data.vibe,
    interests: data.interests,
    botReport: await runBotVerificationWithAI(data),
    status: "pending",
    createdAt: new Date().toISOString(),
    reviewedAt: null,
    passwordHash: data.passwordHash,
  };
  const { error } = await getSupabaseAdmin().from("verification_requests").insert(toVerificationRow(req));
  // The database allows only one pending request per username.
  if (error?.code === "23505") {
    return { error: "A verification request for this username is already under review." };
  }
  if (error) throw new Error(`[supabase:createVerificationRequest] ${error.message}`);
  const { passwordHash: _hash, ...request } = req;
  void _hash;
  return { request };
}

export async function reviewVerificationRequest(
  id: string,
  action: "approve" | "reject",
): Promise<{ request?: VerificationRequest; error?: string }> {
  await ensureSeeded();
  const sb = getSupabaseAdmin();
  const req = assertOk(
    await sb.from("verification_requests").select("*").eq("id", id).maybeSingle(),
    "reviewVerificationRequest",
  ) as VerificationRequestRow | null;
  if (!req) return { error: "Verification request not found." };
  if (req.status !== "pending") return { error: `This request was already ${req.status}.` };

  // Only create the real Creator account in Supabase when the Developer grants manual Green Light!
  if (action === "approve") {
    const user =
      (await createUser(req.username, req.password_hash, "creator")) ?? (await findUserByUsername(req.username));
    // Same hash means an earlier approval stopped halfway. Otherwise the username belongs to someone else.
    if (!user || user.passwordHash !== req.password_hash) {
      return { error: "Someone else has taken this username since. Reject the request and ask them to pick another." };
    }
    await upsertVerifiedArtist(user.id, {
      id: user.creatorId ?? user.id,
      name: req.artist_name,
      handle: req.handle,
      specialization: req.specialization,
      setup: req.setup,
      city: req.city,
      spotifyUrl: req.spotify_url,
      spotifyListeners: req.spotify_listeners,
      localBuzz: req.local_buzz,
      demoTitle: req.demo_title,
      vibe: req.vibe,
      interests: req.interests,
      fee: req.fee,
      bio: req.bio,
      verifiedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    });
  }

  const row = assertOk(
    await sb
      .from("verification_requests")
      .update({ status: action === "approve" ? "approved" : "rejected", reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single(),
    "reviewVerificationRequest_save",
  );
  return { request: toVerificationRequest(row as VerificationRequestRow) };
}
