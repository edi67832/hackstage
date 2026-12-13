// GET  → Developer-only list of artist verification requests (with AI pre-check reports + Link Tree).
// POST → Public artist signup submission: runs AI pre-check and queues for manual Developer approval.
import { getUser } from "@/lib/server/auth";
import { hashPassword } from "@/lib/server/password";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";
import type { Interest, Vibe } from "@/lib/vocab";

export async function GET() {
  const user = await getUser();
  if (!user?.isDeveloper) {
    return Response.json({ error: "Developer access required." }, { status: 403 });
  }
  const requests = await repo.listVerificationRequests();
  return Response.json({ requests });
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "verification_requests", 60, 15 * 60 * 1000);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const artistName = typeof body?.artistName === "string" ? body.artistName.trim() : "";
  const handle = typeof body?.handle === "string" ? body.handle.trim() : "";
  const specialization = typeof body?.specialization === "string" ? body.specialization.trim() : "";
  const setup = typeof body?.setup === "string" ? body.setup.trim() : "Solo";
  const city = typeof body?.city === "string" ? body.city.trim() : "";
  const spotifyUrl = typeof body?.spotifyUrl === "string" ? body.spotifyUrl.trim() : "";
  const spotifyListeners = Math.min(2e9, Math.max(0, Math.round(Number(body?.spotifyListeners) || 0)));
  const fee = Math.min(1e6, Math.max(50, Math.round(Number(body?.fee) || 400)));
  const localBuzz = typeof body?.localBuzz === "string" ? body.localBuzz.trim() : "";
  const demoTitle = typeof body?.demoTitle === "string" ? body.demoTitle.trim() : "";
  const bio = typeof body?.bio === "string" ? body.bio.trim() : "";
  const vibe: Vibe[] = Array.isArray(body?.vibe) && body.vibe.length ? body.vibe : ["authentic", "energetic"];
  const interests: Interest[] = Array.isArray(body?.interests) && body.interests.length ? body.interests : ["music", "pop"];

  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return Response.json(
      { error: "Usernames are 3 to 30 characters: letters, numbers, dots, dashes or underscores." },
      { status: 400 },
    );
  }
  if (password.length < 6 || password.length > 200) {
    return Response.json({ error: "Use a password of at least 6 characters." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Enter a valid email address so we can notify you once verified." }, { status: 400 });
  }
  if (!artistName || !handle || !specialization || !city || !spotifyUrl || !localBuzz || !demoTitle) {
    return Response.json({ error: "Please complete all required creator verification fields." }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  const result = await repo.createVerificationRequest({
    username,
    email,
    passwordHash,
    artistName,
    handle: handle.startsWith("@") ? handle : `@${handle}`,
    specialization,
    setup,
    city,
    spotifyUrl,
    spotifyListeners,
    fee,
    localBuzz,
    demoTitle,
    bio: bio || `${specialization} (${setup}) based in ${city}.`,
    vibe,
    interests,
  });

  if (result.error) {
    return Response.json({ error: result.error }, { status: 409 });
  }
  return Response.json({ request: result.request }, { status: 201 });
}
