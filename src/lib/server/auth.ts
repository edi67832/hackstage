// Sessions and access checks for route handlers. Every API route that touches account data
// calls requireUser() itself: the proxy's redirect is only a convenience, not a guard.
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { Role, SessionUser } from "@/lib/types";
import * as repo from "./repo";

export const SESSION_COOKIE = "cm_session";
const SESSION_DAYS = 30;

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

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await repo.deleteSession(hashToken(token));
  store.delete(SESSION_COOKIE);
}

export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await repo.findSession(hashToken(token));
  if (!session) return null;
  const user = await repo.findUserById(session.userId);
  if (!user) return null;
  const out: SessionUser = { id: user.id, username: user.username, role: user.role };
  if (user.creatorId) {
    out.creatorId = user.creatorId;
    out.listed = (await repo.getCreatorRecord(user.creatorId))?.listed ?? false;
  }
  return out;
}

/** The signed-in user with the given role, or a ready-made error response. */
export async function requireUser(role?: Role): Promise<{ user: SessionUser; error?: never } | { user?: never; error: Response }> {
  const user = await getUser();
  if (!user) return { error: Response.json({ error: "Please log in." }, { status: 401 }) };
  if (role && user.role !== role) {
    return { error: Response.json({ error: `Only ${role} accounts can do this.` }, { status: 403 }) };
  }
  return { user };
}
