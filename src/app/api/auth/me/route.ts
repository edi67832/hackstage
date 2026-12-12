// GET → { user, unread }  Who is signed in, and how many notifications they haven't seen.
import { getUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function GET() {
  const user = await getUser();
  return Response.json({ user, unread: user ? await repo.unreadCount(user) : 0 });
}
