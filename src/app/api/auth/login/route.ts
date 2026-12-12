// POST { username, password } → { user }  Signs in.
import { getUser, startSession } from "@/lib/server/auth";
import { verifyPassword } from "@/lib/server/password";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";

export async function POST(request: Request) {
  const limited = rateLimit(request, "login", 15, 15 * 60 * 1000);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const user = username ? await repo.findUserByUsername(username) : null;
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return Response.json({ error: "That username and password don't match." }, { status: 401 });
  }
  await startSession(user.id);
  return Response.json({ user: await getUser() });
}
