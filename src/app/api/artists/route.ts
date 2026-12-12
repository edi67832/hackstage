// Public directory of listed creators + verified artists from Supabase.
// GET → { creators, verifiedArtists }
import { connection } from "next/server";
import * as repo from "@/lib/server/repo";

export async function GET() {
  // Nothing else here reads the request, so without this Next would save the list at build time.
  await connection();
  const [creators, verifiedArtists] = await Promise.all([
    repo.listListedCreators(),
    repo.listVerifiedArtists(),
  ]);
  return Response.json({ creators, verifiedArtists });
}
