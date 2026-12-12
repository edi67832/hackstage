// POST { username, password, role } → { user }  Creates an account and signs it in.
import { getUser, startSession } from "@/lib/server/auth";
import { hashPassword } from "@/lib/server/password";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";

export async function POST(request: Request) {
  const limited = rateLimit(request, "signup", 10, 15 * 60 * 1000);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role === "creator" || body?.role === "business" ? body.role : null;

  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return Response.json({ error: "Usernames are 3 to 30 characters: letters, numbers, dots, dashes or underscores." }, { status: 400 });
  }
  if (password.length < 6 || password.length > 200) {
    return Response.json({ error: "Use a password of at least 6 characters." }, { status: 400 });
  }
  if (!role) return Response.json({ error: "Choose a creator or a business account." }, { status: 400 });

  const user = await repo.createUser(username, await hashPassword(password), role);
  if (!user) return Response.json({ error: "That username is taken. Try another." }, { status: 409 });

  await startSession(user.id);
  return Response.json({ user: await getUser() });
}
