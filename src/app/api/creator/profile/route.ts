// Creator accounts only.
// GET → { profile, listed }   The creator's own profile.
// PUT { ...profile } → { profile }   Saves it. A saved profile is listed, so businesses can match with it.
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import { INTERESTS, PLATFORMS, VIBES } from "@/lib/vocab";

const text = (max: number) => z.string().trim().min(1).max(max);

const Profile = z
  .object({
    name: text(60),
    handle: text(40),
    niche: text(60),
    city: text(60),
    country: text(60),
    platforms: z.array(z.enum(PLATFORMS)).min(1, "Pick at least one platform."),
    followers: z.number().int().min(0).max(1e9),
    engagement: z.number().min(0).max(100),
    audienceAge: z.tuple([z.number().int().min(13).max(99), z.number().int().min(13).max(99)]),
    audienceInterests: z.array(z.enum(INTERESTS)).min(1, "Pick at least one thing your fans are into."),
    tags: z.array(z.enum(INTERESTS)).min(1, "Pick at least one thing your content is about."),
    vibe: z.array(z.enum(VIBES)).min(1, "Pick at least one style."),
    fee: z.number().int().min(50).max(1e6),
    bio: text(300),
  })
  .refine((p) => p.audienceAge[0] < p.audienceAge[1], { message: "The first age needs to be lower than the second." });

export async function GET() {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const record = user.creatorId ? await repo.getCreatorRecord(user.creatorId) : null;
  if (!record) return Response.json({ error: "No profile for this account." }, { status: 404 });
  return Response.json({ profile: await repo.getCreator(record.id), listed: record.listed });
}

export async function PUT(request: Request) {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const parsed = Profile.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Check the form and try again." }, { status: 400 });
  }
  const handle = parsed.data.handle.startsWith("@") ? parsed.data.handle : `@${parsed.data.handle}`;
  const profile = await repo.updateCreatorProfile(user.creatorId!, { ...parsed.data, handle });
  return Response.json({ profile });
}
