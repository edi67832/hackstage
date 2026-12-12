// POST { username, password } → { user }  Signs in.
// Developer login: username "regele" with the password in DEV_PASSWORD. Without that variable it is off,
// except on a local dev server, where the password is "stn".
import { DEV_ACCOUNT, DEV_USERNAME, getUser, setDevMode, startSession } from "@/lib/server/auth";
import { hashPassword, verifyPassword } from "@/lib/server/password";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";

const DEV_PASSWORD = process.env.DEV_PASSWORD || (process.env.NODE_ENV === "development" ? "stn" : null);

export async function POST(request: Request) {
  const limited = rateLimit(request, "login", 15, 15 * 60 * 1000);
  if (limited) return limited;
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (DEV_PASSWORD && username === DEV_USERNAME && password === DEV_PASSWORD) {
    let devUser = await repo.findUserByUsername(DEV_ACCOUNT);
    if (!devUser) {
      devUser = await repo.createUser(DEV_ACCOUNT, await hashPassword(DEV_PASSWORD), "creator");
    }
    if (!devUser) {
      return Response.json({ error: "Could not start developer session." }, { status: 500 });
    }
    await startSession(devUser.id);
    await setDevMode("developer");
    return Response.json({ user: await getUser() });
  }

  const user = username ? await repo.findUserByUsername(username) : null;
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return Response.json({ error: "That username and password don't match." }, { status: 401 });
  }
  await startSession(user.id);
  return Response.json({ user: await getUser() });
}
