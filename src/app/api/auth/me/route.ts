// GET → { user, unread }  Who is signed in, and how many notifications they haven't seen.
import { getUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import { isSupabaseConfigured } from "@/lib/server/supabase";

export async function GET() {
  const user = await getUser();
  if (user?.isDeveloper && isSupabaseConfigured()) {
    await repo.ensureDevAccountSeeded(user.id, user.creatorId);
  }
  const unread = user && isSupabaseConfigured() ? await repo.unreadCount(user) : 0;
  return Response.json({ user, unread });
}
