// Public directory of listed creators + verified artists from Supabase.
// GET → { creators, verifiedArtists }
import * as repo from "@/lib/server/repo";

export async function GET() {
  const [creators, verifiedArtists] = await Promise.all([
    repo.listListedCreators(),
    repo.listVerifiedArtists(),
  ]);
  return Response.json({ creators, verifiedArtists });
}
