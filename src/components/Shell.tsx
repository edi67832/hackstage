"use client";

// Page frame for the whole app: tabs along the top on desktop, a tab bar at the bottom on phones
// (the same shape an iPhone app would use), and a second row for the steps inside a section.
// - Everyone, signed in or not: Events and Artists.
// - Businesses also get Dashboard and Campaigns (Brief, Casting, Campaign, Sent).
// - Creators also get Dashboard, Offers and the Artist Studio (Open slots, Requests).
// The frame also keeps each page to its kind of account.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { useRequireRole, useSession, type Access } from "@/lib/session";
import { post, useStore } from "@/lib/store";
import type { SessionUser } from "@/lib/types";
import { LanguageSelect } from "./LanguageSelect";
import { Wordmark, wrap } from "./ui";

export type Step =
  | "events"
  | "artists"
  | "dashboard"
  | "brief"
  | "casting"
  | "campaign"
  | "campaigns"
  | "inbox"
  | "profile"
  | "verify"
  | "studio"
  | "requests";

const CAMPAIGN_STEPS: Step[] = ["brief", "casting", "campaign", "campaigns"];
const STUDIO_STEPS: Step[] = ["studio", "requests", "verify"];

const ICONS = {
  events: <path d="M4 7h16v12H4zM8 3v4M16 3v4M4 11h16" />,
  artists: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />,
  dashboard: <path d="M4 20V11M9.5 20V5M15 20v-7M20.5 20V8M3 20.5h18" />,
  campaigns: <path d="M4 10v4h3l9 5V5l-9 5H4zM19.5 9.5v5M8 14.5l1.5 5" />,
  inbox: <path d="M3.5 13.5L6 5h12l2.5 8.5V19h-17zM3.5 13.5H9a3 3 0 006 0h5.5" />,
  studio: <path d="M9 18V5.5l10-2V16M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />,
  verify: <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zM9.5 12l1.8 1.8L15 10" />,
} as const;

type Tab = { id: keyof typeof ICONS; label: string; href: string; ready: boolean; active: boolean; badge?: number };
type SubTab = { id: Step; label: string; href: string; ready: boolean; badge?: number };

// Literal class names, so Tailwind can see them.
const COLUMNS: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5" };

export function Shell({ current, role = "business", children }: { current: Step; role?: Access; children: React.ReactNode }) {
  const { brief, picked, verifiedProfile, scoutApplications, lang } = useStore();
  const copy = t(lang).nav;
  const { user: session, unread } = useSession();
  const user = useRequireRole(role);

  const tabs: Tab[] = [
    { id: "events", label: copy.events, href: "/", ready: true, active: current === "events" },
    { id: "artists", label: copy.artists, href: "/artists", ready: true, active: current === "artists" },
  ];
  let subTabs: SubTab[] = [];

  if (session?.role === "business") {
    tabs.push(
      { id: "dashboard", label: copy.dashboard, href: "/dashboard", ready: true, active: current === "dashboard" },
      { id: "campaigns", label: copy.campaigns, href: "/studio/brief", ready: true, active: CAMPAIGN_STEPS.includes(current), badge: unread },
    );
    if (CAMPAIGN_STEPS.includes(current)) {
      subTabs = [
        { id: "brief", label: copy.brief, href: "/studio/brief", ready: true },
        { id: "casting", label: copy.casting, href: "/casting", ready: Boolean(brief) },
        { id: "campaign", label: copy.campaign, href: "/campaign", ready: Boolean(brief) && picked.length > 0 },
        { id: "campaigns", label: copy.sent, href: "/campaigns", ready: true, badge: unread },
      ];
    }
  } else if (session?.role === "creator") {
    const listed = Boolean(session.listed);
    tabs.push(
      { id: "dashboard", label: copy.dashboard, href: "/dashboard", ready: listed, active: current === "dashboard" },
      { id: "inbox", label: copy.offers, href: "/inbox", ready: listed, active: current === "inbox", badge: unread },
      { id: "studio", label: copy.studio, href: "/studio", ready: true, active: STUDIO_STEPS.includes(current) },
    );
    if (STUDIO_STEPS.includes(current) && verifiedProfile) {
      subTabs = [
        { id: "studio", label: copy.openSlots, href: "/studio", ready: true },
        { id: "requests", label: copy.requests, href: "/studio/requests", ready: true, badge: Object.keys(scoutApplications).length },
      ];
    }
  } else if (session === null) {
    tabs.push({ id: "verify", label: copy.getVerified, href: "/verify", ready: true, active: current === "verify" });
  }

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="shrink-0">
        <div className={`${wrap} flex h-16 items-center justify-between gap-4 md:h-20`}>
          <Wordmark />
          <nav aria-label={copy.mainLabel} className="hidden gap-5 md:flex lg:gap-8">
            {tabs.map((tab) => (
              <TextTab key={tab.id} tab={tab} active={tab.active} className="border-b-[3px] border-transparent py-1 aria-[current=page]:border-ink" />
            ))}
          </nav>
          <Account user={session} onProfile={current === "profile"} />
        </div>
        {subTabs.length > 0 && (
          <nav aria-label={copy.stepsLabel} className="bg-floor">
            <div className={`${wrap} flex gap-6 overflow-x-auto`}>
              {subTabs.map((tab) => (
                <TextTab
                  key={tab.id}
                  tab={tab}
                  active={tab.id === current}
                  quietBadge={tab.id === "requests"}
                  className="min-h-11 shrink-0 text-sm aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                />
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex flex-1 flex-col">{role === "public" || user ? children : null}</main>

      <nav
        aria-label={copy.mainLabel}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-wall pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className={`grid h-16 ${COLUMNS[tabs.length]}`}>
          {tabs.map((tab) => {
            const inner = (
              <>
                <span className="relative">
                  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                    {ICONS[tab.id]}
                  </svg>
                  <Badge count={tab.badge} className="absolute -top-1.5 -right-3" />
                </span>
                {tab.label}
              </>
            );
            const cls = "flex flex-col items-center justify-center gap-0.5 text-xs font-semibold";
            return tab.ready ? (
              <Link key={tab.id} href={tab.href} aria-current={tab.active ? "page" : undefined} className={`${cls} text-soft aria-[current=page]:text-ink`}>
                {inner}
              </Link>
            ) : (
              <span key={tab.id} className={`${cls} text-soft/45`}>
                {inner}
              </span>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function TextTab({
  tab,
  active,
  className,
  quietBadge = false,
}: {
  tab: { label: string; href: string; ready: boolean; badge?: number };
  active: boolean;
  className: string;
  quietBadge?: boolean;
}) {
  const cls = `inline-flex items-center gap-2 font-semibold whitespace-nowrap ${className}`;
  if (!tab.ready) return <span className={`${cls} text-soft/50`}>{tab.label}</span>;
  return (
    <Link href={tab.href} aria-current={active ? "page" : undefined} className={`${cls} text-soft hover:text-ink aria-[current=page]:text-ink`}>
      {tab.label}
      {quietBadge ? Boolean(tab.badge) && <span>({tab.badge})</span> : <Badge count={tab.badge} />}
    </Link>
  );
}

function Badge({ count, className = "" }: { count?: number; className?: string }) {
  const { lang } = useStore();
  if (!count) return null;
  return (
    <span className={`inline-flex min-w-5 items-center justify-center rounded-full bg-alert px-1.5 text-xs leading-5 font-bold text-white ${className}`}>
      {count}
      <span className="sr-only"> {t(lang).nav.new}</span>
    </span>
  );
}

// Icons on phones, where the wordmark and language switch need the room; words from sm up.
const accountLink =
  "inline-flex min-h-11 min-w-8 shrink-0 items-center justify-center font-semibold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink";

function Account({ user, onProfile }: { user: SessionUser | null | undefined; onProfile: boolean }) {
  const router = useRouter();
  const { setUser } = useSession();
  const store = useStore();
  const copy = t(store.lang).nav;
  const tickets = store.tickets.reduce((sum, order) => sum + order.quantity, 0);

  async function logout() {
    await post("/api/auth/logout", {}).catch(() => undefined);
    store.clearAccount();
    setUser(null);
    router.replace("/login");
  }

  return (
    <div className="flex min-w-0 items-center gap-2 text-sm sm:gap-4">
      {tickets > 0 && (
        <Link href="/#my-tickets" className="hidden shrink-0 rounded-full bg-floor px-3 py-1.5 font-semibold hover:bg-line/70 lg:inline-flex">
          {copy.tickets(tickets)}
        </Link>
      )}
      <LanguageSelect />
      {user === null && (
        <Link href="/login" className={accountLink}>
          {copy.logIn}
        </Link>
      )}
      {user && (
        <>
          {user.role === "creator" ? (
            <Link href="/profile" aria-current={onProfile ? "page" : undefined} title={user.username} aria-label={copy.myProfile} className={accountLink}>
              <AccountIcon>{ICONS.artists}</AccountIcon>
              <span className="max-sm:hidden">{copy.myProfile}</span>
            </Link>
          ) : (
            <span className="truncate text-soft max-sm:hidden">{user.username}</span>
          )}
          <button onClick={logout} aria-label={copy.logOut} className={accountLink}>
            <AccountIcon>
              <path d="M14 4H5v16h9M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" />
            </AccountIcon>
            <span className="max-sm:hidden">{copy.logOut}</span>
          </button>
        </>
      )}
    </div>
  );
}

function AccountIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-6 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {children}
    </svg>
  );
}
