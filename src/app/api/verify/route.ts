// Creator artist verification stored in Supabase.
// GET  → { profile }  (for signed-in creator)
// POST { ...profile } → { profile }
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import type { VerifiedArtistProfile } from "@/lib/types";
import { INTERESTS, VIBES, type Interest, type Vibe } from "@/lib/vocab";

const VALID_VIBES = new Set<string>(VIBES);
const VALID_INTERESTS = new Set<string>(INTERESTS);

export async function GET() {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const profile = await repo.getVerifiedArtist(user.id);
  return Response.json({ profile });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser("creator");
  if (error) return error;

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  if (!name) {
    return Response.json({ error: "Artist name is required." }, { status: 400 });
  }

  const rawHandle = typeof body?.handle === "string" ? body.handle.trim().slice(0, 60) : "";
  const handle = rawHandle ? (rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`) : `@${user.username}`;

  const vibe = Array.isArray(body?.vibe)
    ? body.vibe.filter((v: unknown): v is Vibe => typeof v === "string" && VALID_VIBES.has(v)).slice(0, 3)
    : [];
  const interests = Array.isArray(body?.interests)
    ? body.interests.filter((i: unknown): i is Interest => typeof i === "string" && VALID_INTERESTS.has(i)).slice(0, 4)
    : [];

  const rawSpotifyUrl = typeof body?.spotifyUrl === "string" ? body.spotifyUrl.trim().slice(0, 300) : "";
  let spotifyUrl = "https://open.spotify.com/artist/verified";
  if (rawSpotifyUrl) {
    let parsedUrl: URL | null = null;
    try {
      parsedUrl = new URL(rawSpotifyUrl);
    } catch {}
    if (!parsedUrl || !["http:", "https:"].includes(parsedUrl.protocol)) {
      return Response.json({ error: "Enter a valid streaming URL starting with https://" }, { status: 400 });
    }
    spotifyUrl = parsedUrl.toString();
  }

  const profile: VerifiedArtistProfile = {
    id: typeof body?.id === "string" && body.id.trim() ? body.id.trim().slice(0, 80) : user.creatorId || user.id,
    name,
    handle,
    specialization: typeof body?.specialization === "string" ? body.specialization.trim().slice(0, 160) : "",
    setup: typeof body?.setup === "string" && body.setup.trim() ? body.setup.trim().slice(0, 60) : "Solo",
    city: typeof body?.city === "string" && body.city.trim() ? body.city.trim().slice(0, 80) : "Bucharest",
    spotifyUrl,
    spotifyListeners: Math.max(0, Math.round(Number(body?.spotifyListeners) || 0)),
    localBuzz: typeof body?.localBuzz === "string" ? body.localBuzz.trim().slice(0, 500) : "",
    demoTitle: typeof body?.demoTitle === "string" && body.demoTitle.trim() ? body.demoTitle.trim().slice(0, 160) : "Live Demo Session",
    vibe: vibe.length ? vibe : ["authentic", "energetic"],
    interests: interests.length ? interests : ["music", "pop", "festivals"],
    fee: Math.max(50, Math.round(Number(body?.fee) || 400)),
    bio: typeof body?.bio === "string" ? body.bio.trim().slice(0, 500) : "",
    verifiedAt:
      typeof body?.verifiedAt === "string" && body.verifiedAt.trim()
        ? body.verifiedAt.trim().slice(0, 40)
        : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
  };

  const saved = await repo.upsertVerifiedArtist(user.id, profile);
  return Response.json({ profile: saved });
}
