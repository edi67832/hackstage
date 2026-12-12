// Sessions and access checks for route handlers. Every API route that touches account data
// calls requireUser() itself: the proxy's redirect is only a convenience, not a guard.
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { DevView, Role, SessionUser } from "@/lib/types";
import * as repo from "./repo";
import { isSupabaseConfigured } from "./supabase";

export const SESSION_COOKIE = "cm_session";
export const DEV_MODE_COOKIE = "cm_dev_mode";
/** What the developer types on the login page. */
export const DEV_USERNAME = "regele";
/** The stored account. Sign-up doesn't allow ":" in usernames, so nobody else can register this one. */
export const DEV_ACCOUNT = "dev:regele";
const DEV_FALLBACK_TOKEN = "dev-regele-local-session";
const SESSION_DAYS = 30;

const VALID_DEV_VIEWS = new Set<DevView>(["developer", "creator", "business"]);

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  await repo.createSession(hashToken(token), userId, expires);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function setDevMode(mode: DevView) {
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  (await cookies()).set(DEV_MODE_COOKIE, mode, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function startDevFallbackSession() {
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  const store = await cookies();
  store.set(SESSION_COOKIE, DEV_FALLBACK_TOKEN, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
  await setDevMode("developer");
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token && token !== DEV_FALLBACK_TOKEN && isSupabaseConfigured()) {
    await repo.deleteSession(hashToken(token));
  }
  store.delete(SESSION_COOKIE);
  store.delete(DEV_MODE_COOKIE);
}

export async function getUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  if (token === DEV_FALLBACK_TOKEN) {
    if (isSupabaseConfigured() || process.env.NODE_ENV === "production") return null;
    const rawMode = cookieStore.get(DEV_MODE_COOKIE)?.value as DevView | undefined;
    const devView: DevView = rawMode && VALID_DEV_VIEWS.has(rawMode) ? rawMode : "developer";
    return {
      id: "dev-regele",
      username: DEV_USERNAME,
      role: devView === "business" ? "business" : "creator",
      creatorId: "u-regele",
      listed: true,
      isDeveloper: true,
      devView,
    };
  }

  if (!isSupabaseConfigured()) return null;
  const session = await repo.findSession(hashToken(token));
  if (!session) return null;
  const user = await repo.findUserById(session.userId);
  if (!user) return null;

  const isDev = user.username === DEV_ACCOUNT;
  const rawMode = cookieStore.get(DEV_MODE_COOKIE)?.value as DevView | undefined;
  const devView: DevView | undefined = isDev
    ? rawMode && VALID_DEV_VIEWS.has(rawMode)
      ? rawMode
      : "developer"
    : undefined;

  const effectiveRole: Role =
    isDev && devView === "business" ? "business" : isDev && devView ? "creator" : user.role;

  const out: SessionUser = {
    id: user.id,
    username: isDev ? DEV_USERNAME : user.username,
    role: effectiveRole,
  };
  if (user.creatorId) {
    out.creatorId = user.creatorId;
    out.listed = isDev ? true : ((await repo.getCreatorRecord(user.creatorId))?.listed ?? false);
  }
  if (isDev) {
    out.isDeveloper = true;
    out.devView = devView;
  }
  return out;
}

/** The signed-in user with the given role, or a ready-made error response. */
export async function requireUser(role?: Role): Promise<{ user: SessionUser; error?: never } | { user?: never; error: Response }> {
  const user = await getUser();
  if (!user) return { error: Response.json({ error: "Please log in." }, { status: 401 }) };
  if (role && user.role !== role && !(user.isDeveloper && user.devView === "developer")) {
    return { error: Response.json({ error: `Only ${role} accounts can do this.` }, { status: 403 }) };
  }
  return { user };
}
