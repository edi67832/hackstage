// The app's data access layer. Server-only: route handlers call these functions, never the file directly.
//
// Today everything lives in one JSON file (data/db.json, git-ignored), which is fine for local testing.
// To move to Supabase or Vercel Postgres later, rewrite the bodies of the exported functions below
// against the database and keep their names and shapes: nothing else in the app touches storage.
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { CREATORS } from "@/data/creators";
import type {
  Creator,
  OfferStatus,
  Platform,
  Role,
  SentCampaign,
  SentOffer,
  VerificationRequest,
  VerificationRequestStatus,
} from "@/lib/types";
import { runBotVerification, type VerificationInput } from "./bot-verify";
import { DEMO_BUSINESSES, buildHistory } from "./history";
import { hashPassword } from "./password";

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

/** 1: accounts. 2: posts, revenue and seeded dashboard history. 3: bigger demo history. */
const DB_VERSION = 3;

type Db = {
  version: number;
  users: UserRecord[];
  sessions: SessionRecord[];
  creators: CreatorRecord[];
  campaigns: SentCampaign[];
  offers: SentOffer[];
  verificationRequests?: VerificationRequestRecord[];
};

/** Every seeded creator signs in with firstname.lastname and this password. */
export const SEED_CREATOR_PASSWORD = "creator123";
/** A ready-made business account for testing. */
export const SEED_BUSINESS = { username: "demo.business", password: "business123" };

const FILE = path.join(process.cwd(), "data", "db.json");

/** "Rareș Costache" → "rares.costache" */
export function seedUsername(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ".");
}

async function seed(): Promise<Db> {
  const now = new Date().toISOString();
  const db: Db = { version: 1, users: [], sessions: [], creators: [], campaigns: [], offers: [] };
  const creatorHash = await hashPassword(SEED_CREATOR_PASSWORD);
  for (const c of CREATORS) {
    const userId = randomUUID();
    db.users.push({ id: userId, username: seedUsername(c.name), passwordHash: creatorHash, role: "creator", creatorId: c.id, createdAt: now });
    db.creators.push({ ...c, userId, listed: true });
  }
  db.users.push({
    id: randomUUID(),
    username: SEED_BUSINESS.username,
    passwordHash: await hashPassword(SEED_BUSINESS.password),
    role: "business",
    createdAt: now,
  });
  return db;
}

/** Brings an older file up to date, keeping everything already in it. */
async function upgrade(db: Db) {
  if (db.version < DB_VERSION) {
    for (const o of db.offers) o.post ??= null;
    for (const c of db.campaigns) c.revenue ??= null;
    // Replace any older demo history; real campaigns and offers stay.
    db.campaigns = db.campaigns.filter((c) => !c.demo);
    db.offers = db.offers.filter((o) => !o.demo);
    // Two more demo businesses, so creators have more than one partner in their history.
    const hash = await hashPassword(SEED_BUSINESS.password);
    const ids = [];
    for (const biz of DEMO_BUSINESSES) {
      let user = db.users.find((u) => u.username === biz.username);
      if (!user) {
        user = { id: randomUUID(), username: biz.username, passwordHash: hash, role: "business", createdAt: new Date().toISOString() };
        db.users.push(user);
      }
      ids.push(user.id);
    }
    const history = buildHistory(ids);
    db.campaigns.push(...history.campaigns);
    db.offers.push(...history.offers);
    db.version = DB_VERSION;
  }
}

async function load(): Promise<Db> {
  let db: Db;
  try {
    db = JSON.parse(await fs.readFile(FILE, "utf8")) as Db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    db = await seed();
  }
  if (db.version < DB_VERSION) {
    await upgrade(db);
    await save(db);
  }
  return db;
}

async function save(db: Db) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, FILE);
}

// One operation at a time, so two requests never overwrite each other's changes.
const g = globalThis as unknown as { __cmQueue?: Promise<unknown> };
function run<T>(fn: (db: Db) => T | Promise<T>, write: boolean): Promise<T> {
  const next = (g.__cmQueue ?? Promise.resolve()).then(async () => {
    const db = await load();
    const result = await fn(db);
    if (write) await save(db);
    return result;
  });
  g.__cmQueue = next.catch(() => undefined);
  return next;
}
const read = <T>(fn: (db: Db) => T) => run(fn, false);
const write = <T>(fn: (db: Db) => T | Promise<T>) => run(fn, true);

function strip(record: CreatorRecord): Creator {
  const c: Partial<CreatorRecord> = { ...record };
  delete c.userId;
  delete c.listed;
  return c as Creator;
}

// ---------- Users ----------

export function findUserByUsername(username: string) {
  return read((db) => db.users.find((u) => u.username === username) ?? null);
}

export function findUserById(id: string) {
  return read((db) => db.users.find((u) => u.id === id) ?? null);
}

/** Creates the user, and for creators an empty unlisted profile. Returns null if the name is taken. */
export function createUser(username: string, passwordHash: string, role: Role) {
  return write((db) => {
    if (db.users.some((u) => u.username === username)) return null;
    const user: UserRecord = { id: randomUUID(), username, passwordHash, role, createdAt: new Date().toISOString() };
    if (role === "creator") {
      let creatorId = `u-${username.replace(/[^a-z0-9]+/g, "-")}`;
      while (db.creators.some((c) => c.id === creatorId)) creatorId += "-x";
      user.creatorId = creatorId;
      db.creators.push(emptyCreator(creatorId, user.id, username));
    }
    db.users.push(user);
    return user;
  });
}

function emptyCreator(id: string, userId: string, username: string): CreatorRecord {
  return {
    id,
    userId,
    listed: false,
    name: username,
    handle: `@${username}`,
    niche: "",
    city: "",
    country: "Romania",
    platforms: [],
    followers: 0,
    engagement: 0,
    audienceAge: [18, 30],
    audienceInterests: [],
    tags: [],
    vibe: [],
    fee: 0,
    bio: "",
  };
}

// ---------- Sessions ----------

export function createSession(tokenHash: string, userId: string, expiresAt: Date) {
  return write((db) => {
    const now = Date.now();
    db.sessions = db.sessions.filter((s) => Date.parse(s.expiresAt) > now);
    db.sessions.push({ tokenHash, userId, expiresAt: expiresAt.toISOString() });
  });
}

export function findSession(tokenHash: string) {
  return read((db) => {
    const s = db.sessions.find((x) => x.tokenHash === tokenHash);
    return s && Date.parse(s.expiresAt) > Date.now() ? s : null;
  });
}

export function deleteSession(tokenHash: string) {
  return write((db) => {
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
  });
}

// ---------- Creators ----------

/** Creators a business can be matched with. */
export function listListedCreators() {
  return read((db) => db.creators.filter((c) => c.listed).map(strip));
}

export function getCreator(id: string) {
  return read((db) => {
    const c = db.creators.find((x) => x.id === id);
    return c ? strip(c) : null;
  });
}

export function getCreatorRecord(id: string) {
  return read((db) => db.creators.find((x) => x.id === id) ?? null);
}

export function getCreators(ids: string[]) {
  return read((db) => ids.flatMap((id) => db.creators.filter((c) => c.id === id).map(strip)));
}

export function updateCreatorProfile(id: string, profile: Omit<Creator, "id">) {
  return write((db) => {
    const c = db.creators.find((x) => x.id === id);
    if (!c) return null;
    Object.assign(c, profile, { id, listed: true });
    return strip(c);
  });
}

// ---------- Campaigns and offers ----------

export function createCampaign(campaign: Omit<SentCampaign, "id" | "createdAt">, offers: Omit<SentOffer, "id" | "campaignId" | "createdAt">[]) {
  return write((db) => {
    const createdAt = new Date().toISOString();
    const record: SentCampaign = { ...campaign, id: randomUUID(), createdAt };
    db.campaigns.push(record);
    for (const o of offers) db.offers.push({ ...o, id: randomUUID(), campaignId: record.id, createdAt });
    return record;
  });
}

export function listCampaignsForBusiness(businessId: string) {
  return read((db) =>
    db.campaigns
      .filter((c) => c.businessId === businessId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({ ...c, offers: db.offers.filter((o) => o.campaignId === c.id) })),
  );
}

export function getCampaignForBusiness(id: string, businessId: string) {
  return read((db) => {
    const c = db.campaigns.find((x) => x.id === id && x.businessId === businessId);
    if (!c) return null;
    const offers = db.offers.filter((o) => o.campaignId === id);
    const creators = c.creatorIds.flatMap((cid) => db.creators.filter((x) => x.id === cid).map(strip));
    return { ...c, offers, creators };
  });
}

export function markAnswersSeen(campaignId: string, businessId: string) {
  return write((db) => {
    for (const o of db.offers) if (o.campaignId === campaignId && o.businessId === businessId && o.answeredAt) o.seenByBusiness = true;
  });
}

export function listOffersForCreator(creatorId: string) {
  return read((db) => db.offers.filter((o) => o.creatorId === creatorId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

/** Opens an offer for its creator, marking it read. */
export function openOfferForCreator(id: string, creatorId: string) {
  return write((db) => {
    const o = db.offers.find((x) => x.id === id && x.creatorId === creatorId);
    if (!o) return null;
    o.seenByCreator = true;
    return o;
  });
}

/** Returns the offer, null if it isn't this creator's, or "posted" once the content is live (answer locked). */
export function answerOffer(id: string, creatorId: string, status: OfferStatus, note: string) {
  return write((db): SentOffer | null | "posted" => {
    const o = db.offers.find((x) => x.id === id && x.creatorId === creatorId);
    if (!o) return null;
    if (o.post) return "posted";
    o.status = status;
    o.note = status === "suggested" ? note : "";
    o.answeredAt = status === "pending" ? null : new Date().toISOString();
    o.seenByBusiness = false;
    return o;
  });
}

/**
 * The creator says the content is live. The first time sets the posting date (when the fee counts as paid);
 * after that it only updates the link, platform and view count.
 * Returns the offer, null if it isn't this creator's, or "not-accepted".
 */
export function recordPost(id: string, creatorId: string, post: { platform: Platform; url: string; views: number }) {
  return write((db): SentOffer | null | "not-accepted" => {
    const o = db.offers.find((x) => x.id === id && x.creatorId === creatorId);
    if (!o) return null;
    if (o.status !== "accepted") return "not-accepted";
    const now = new Date().toISOString();
    o.post = { ...post, postedAt: o.post?.postedAt ?? now, viewsUpdatedAt: now };
    return o;
  });
}

export function setCampaignRevenue(id: string, businessId: string, revenue: number | null) {
  return write((db) => {
    const c = db.campaigns.find((x) => x.id === id && x.businessId === businessId);
    if (!c) return null;
    c.revenue = revenue;
    return c;
  });
}

/** Everything the business dashboard is worked out from. */
export function businessActivity(businessId: string) {
  return read((db) => {
    const campaigns = db.campaigns.filter((c) => c.businessId === businessId);
    const offers = db.offers.filter((o) => o.businessId === businessId);
    const ids = new Set(offers.map((o) => o.creatorId));
    const creators = db.creators.filter((c) => ids.has(c.id)).map(strip);
    return { campaigns, offers, creators };
  });
}

/** Everything the creator dashboard is worked out from. */
export function creatorActivity(creatorId: string) {
  return read((db) => ({ offers: db.offers.filter((o) => o.creatorId === creatorId) }));
}

export function unreadCount(user: { id: string; role: Role; creatorId?: string }) {
  return read((db) =>
    user.role === "creator"
      ? db.offers.filter((o) => o.creatorId === user.creatorId && !o.seenByCreator).length
      : db.offers.filter((o) => o.businessId === user.id && o.answeredAt && !o.seenByBusiness).length,
  );
}

// ---------- Artist Verification Requests (AI Pre-Check + Developer Manual Approval) ----------

function stripVerification(r: VerificationRequestRecord): VerificationRequest {
  const out: Partial<VerificationRequestRecord> = { ...r };
  delete out.passwordHash;
  return out as VerificationRequest;
}

async function ensureVerificationSeeds(db: Db) {
  if (db.verificationRequests && db.verificationRequests.length > 0) return;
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
  db.verificationRequests = [
    {
      id: "vr-seed-selly",
      username: "selly.global",
      email: "booking@sellyglobal.demo",
      ...s1,
      botReport: runBotVerification(s1),
      status: "pending",
      createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
      reviewedAt: null,
      passwordHash: hash,
    },
  ];
}

export function listVerificationRequests() {
  return write(async (db) => {
    await ensureVerificationSeeds(db);
    return (db.verificationRequests ?? []).map(stripVerification);
  });
}

export function createVerificationRequest(data: VerificationInput & { username: string; email: string; passwordHash: string }) {
  return write(async (db): Promise<{ request?: VerificationRequest; error?: string }> => {
    await ensureVerificationSeeds(db);
    if (db.users.some((u) => u.username === data.username)) {
      return { error: "That username is already taken. Try another." };
    }
    if (db.verificationRequests!.some((r) => r.username === data.username && r.status === "pending")) {
      return { error: "A verification request for this username is already under review." };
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
      botReport: runBotVerification(data),
      status: "pending",
      createdAt: new Date().toISOString(),
      reviewedAt: null,
      passwordHash: data.passwordHash,
    };
    db.verificationRequests!.unshift(req);
    return { request: stripVerification(req) };
  });
}

export function reviewVerificationRequest(id: string, action: "approve" | "reject") {
  return write(async (db): Promise<{ request?: VerificationRequest; error?: string }> => {
    await ensureVerificationSeeds(db);
    const req = db.verificationRequests!.find((r) => r.id === id);
    if (!req) return { error: "Verification request not found." };
    const nextStatus: VerificationRequestStatus = action === "approve" ? "approved" : "rejected";
    req.status = nextStatus;
    req.reviewedAt = new Date().toISOString();

    // Only create the real Artist account when the Developer grants manual Green Light!
    if (action === "approve" && !db.users.some((u) => u.username === req.username)) {
      const userId = randomUUID();
      let creatorId = `u-${req.username.replace(/[^a-z0-9]+/g, "-")}`;
      while (db.creators.some((c) => c.id === creatorId)) creatorId += "-x";
      db.users.push({
        id: userId,
        username: req.username,
        passwordHash: req.passwordHash,
        role: "creator",
        creatorId,
        createdAt: new Date().toISOString(),
      });
      db.creators.push({
        id: creatorId,
        userId,
        listed: true,
        name: req.artistName,
        handle: req.handle,
        niche: req.specialization,
        city: req.city,
        country: "Romania",
        platforms: ["instagram", "tiktok"],
        followers: Math.max(1000, req.spotifyListeners),
        engagement: 7.4,
        audienceAge: [17, 27],
        audienceInterests: req.interests,
        tags: req.interests,
        vibe: req.vibe,
        fee: req.fee,
        bio: req.bio,
      });
    }

    return { request: stripVerification(req) };
  });
}
