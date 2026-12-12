"use client";

// Who is signed in, for the browser. Asks /api/auth/me on load, then checks for new
// notifications every few seconds while someone is signed in.
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { DevView, Role, SessionUser } from "./types";

const POLL_MS = 8000;

type Session = {
  /** undefined while loading, null when signed out. */
  user: SessionUser | null | undefined;
  unread: number;
  refresh: () => Promise<void>;
  setUser: (user: SessionUser | null) => void;
  switchDevMode: (mode: DevView) => Promise<SessionUser | null>;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = await res.json();
      const next: SessionUser | null = json.user ?? null;
      // Keep the same object when nothing changed: pages load their data whenever `user`
      // changes, so a fresh copy every poll made them all refetch every few seconds.
      setUser((prev) => (prev && next && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      setUnread(json.unread ?? 0);
    } catch {
      // Offline for a moment: keep what we had.
      setUser((u) => (u === undefined ? null : u));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading the session once on mount
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!user) return;
    const t = setInterval(refresh, POLL_MS);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, refresh]);

  // Show the count in the tab title too, so a creator notices a new offer from another tab.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = unread > 0 ? `(${unread}) ${base}` : base;
  }, [unread]);

  const switchDevMode = useCallback(async (mode: DevView) => {
    const res = await fetch("/api/auth/dev-mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.user) {
      setUser(json.user);
      return json.user as SessionUser;
    }
    return null;
  }, []);

  const value = useMemo(
    () => ({ user, unread, refresh, setUser, switchDevMode }),
    [user, unread, refresh, switchDevMode],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession must be used inside SessionProvider");
  return s;
}

/** Where an account starts after logging in. Every kind of account starts on its dashboard. */
export const HOME = "/dashboard";

/** Who a page is for: one kind of account, any account, or everyone ("public", no login needed). */
export type Access = Role | "any" | "public";

/**
 * Keeps a page to one kind of account ("any" lets both in). Sends signed-out visitors to the login page
 * and the other kind of account to its own home. Returns the user once it's allowed.
 */
export function useRequireRole(role: Access): SessionUser | null {
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (user === undefined || role === "public") return;
    if (user === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (role !== "any" && user.role !== role && !(user.isDeveloper && user.devView === "developer")) {
      router.replace(HOME);
    }
  }, [user, role, router, pathname]);
  const allowed =
    Boolean(user) &&
    (role === "any" || role === "public" || user?.role === role || Boolean(user?.isDeveloper && user?.devView === "developer"));
  return allowed ? user! : null;
}

export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Something went wrong. Try again.");
  return json as T;
}
