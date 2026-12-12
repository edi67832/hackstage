"use client";

// Page frame for both sides of the app: tabs along the top on desktop,
// a tab bar at the bottom on phones (the same shape an iPhone app would use).
// Businesses get Brief, Casting, Campaign and Sent. Creators get Offers and Profile.
// The frame also keeps each page to its kind of account.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRequireRole, useSession } from "@/lib/session";
import { post, useStore } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Wordmark, wrap } from "./ui";

export type Step = "dashboard" | "brief" | "casting" | "campaign" | "campaigns" | "inbox" | "profile";

const ICONS: Record<Step, React.ReactNode> = {
  dashboard: <path d="M4 20V11M9.5 20V5M15 20v-7M20.5 20V8M3 20.5h18" />,
  brief: <path d="M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h3" />,
  casting: <path d="M4 4h7v9H4zM13 4h7v9h-7zM4 16.5h7M13 16.5h7M4 20h4M13 20h4" />,
  campaign: <path d="M4 10v4h3l9 5V5l-9 5H4zM19.5 9.5v5M8 14.5l1.5 5" />,
  campaigns: <path d="M3.5 12L20.5 4l-4 16-5-6.5zM11.5 13.5L20.5 4" />,
  inbox: <path d="M3.5 13.5L6 5h12l2.5 8.5V19h-17zM3.5 13.5H9a3 3 0 006 0h5.5" />,
  profile: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />,
};

type Tab = { id: Step; label: string; href: string; ready: boolean; badge?: number };

export function Shell({ current, role = "business", children }: { current: Step; role?: Role | "any"; children: React.ReactNode }) {
  const { brief, picked } = useStore();
  const { unread } = useSession();
  const user = useRequireRole(role);
  const side = role === "any" ? (user?.role ?? "business") : role;

  const tabs: Tab[] =
    side === "business"
      ? [
          { id: "dashboard", label: "Dashboard", href: "/dashboard", ready: true },
          { id: "brief", label: "Brief", href: "/", ready: true },
          { id: "casting", label: "Casting", href: "/casting", ready: Boolean(brief) },
          { id: "campaign", label: "Campaign", href: "/campaign", ready: Boolean(brief) && picked.length > 0 },
          { id: "campaigns", label: "Sent", href: "/campaigns", ready: true, badge: unread },
        ]
      : [
          { id: "dashboard", label: "Dashboard", href: "/dashboard", ready: Boolean(user?.listed) },
          { id: "inbox", label: "Offers", href: "/inbox", ready: Boolean(user?.listed), badge: unread },
          { id: "profile", label: "Profile", href: "/profile", ready: true },
        ];

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className={`${wrap} flex h-16 shrink-0 items-center justify-between gap-4 md:h-20`}>
        <Wordmark href="/dashboard" />
        <nav aria-label="Main" className="hidden gap-5 md:flex lg:gap-8">
          {tabs.map((t) =>
            t.ready ? (
              <Link
                key={t.id}
                href={t.href}
                aria-current={t.id === current ? "page" : undefined}
                className="inline-flex items-center gap-2 border-b-[3px] border-transparent py-1 font-semibold text-soft hover:text-ink aria-[current=page]:border-ink aria-[current=page]:text-ink"
              >
                {t.label}
                <Badge count={t.badge} />
              </Link>
            ) : (
              <span key={t.id} className="border-b-[3px] border-transparent py-1 font-semibold text-soft/50">
                {t.label}
              </span>
            ),
          )}
        </nav>
        <Account username={user?.username} />
      </header>

      <main className="flex flex-1 flex-col">{user ? children : null}</main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-wall pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className={`grid h-16 ${tabs.length === 5 ? "grid-cols-5" : "grid-cols-3"}`}>
          {tabs.map((t) => {
            const inner = (
              <>
                <span className="relative">
                  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                    {ICONS[t.id]}
                  </svg>
                  <Badge count={t.badge} className="absolute -top-1.5 -right-3" />
                </span>
                {t.label}
              </>
            );
            const cls = "flex flex-col items-center justify-center gap-0.5 text-xs font-semibold";
            return t.ready ? (
              <Link key={t.id} href={t.href} aria-current={t.id === current ? "page" : undefined} className={`${cls} text-soft aria-[current=page]:text-ink`}>
                {inner}
              </Link>
            ) : (
              <span key={t.id} className={`${cls} text-soft/45`}>
                {inner}
              </span>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function Badge({ count, className = "" }: { count?: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={`inline-flex min-w-5 items-center justify-center rounded-full bg-alert px-1.5 text-xs leading-5 font-bold text-white ${className}`}>
      {count}
      <span className="sr-only"> new</span>
    </span>
  );
}

function Account({ username }: { username?: string }) {
  const router = useRouter();
  const { setUser } = useSession();
  const store = useStore();
  async function logout() {
    await post("/api/auth/logout", {}).catch(() => undefined);
    store.reset();
    setUser(null);
    router.replace("/login");
  }
  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
      {username && <span className="truncate text-soft max-sm:max-w-[9rem]">{username}</span>}
      <button onClick={logout} className="min-h-11 shrink-0 font-semibold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink">
        Log out
      </button>
    </div>
  );
}
