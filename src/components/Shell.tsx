"use client";

// Page frame for the whole app (every screen needs an account):
// - Artist / Creator: Artists, Events, Dashboard, Offers, Studio.
// - Business: Artists, Events, Dashboard, Campaigns.
// - Developer only: compact mode switcher to preview Developer, Artist, Business, or Client.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { useRequireRole, useSession, type Access } from "@/lib/session";
import { DEV_PROFILE, post, useStore } from "@/lib/store";
import type { DevView, SessionUser } from "@/lib/types";
import { LanguageSelect } from "./LanguageSelect";
import { Wordmark, wrap } from "./ui";

export type Step =
  | "artists"
  | "events"
  | "dashboard"
  | "brief"
  | "casting"
  | "campaign"
  | "campaigns"
  | "inbox"
  | "profile"
  | "verify"
  | "studio"
  | "requests"
  | "dev";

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
const COLUMNS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
};

const DEV_MODES: { id: DevView; label: string }[] = [
  { id: "developer", label: "Developer" },
  { id: "creator", label: "Creator" },
  { id: "business", label: "Business" },
];

export function Shell({ current, role = "business", children }: { current: Step; role?: Access; children: React.ReactNode }) {
  const { tr } = usePhrases();
  const { brief, picked, scoutApplications, lang } = useStore();
  const copy = t(lang).nav;
  const { user: session, unread } = useSession();
  const user = useRequireRole(role);
  const isDevFull = Boolean(session?.isDeveloper && session.devView === "developer");

  const tabs: Tab[] = isDevFull
    ? [{ id: "verify", label: tr("Review Queue"), href: "/dev", ready: true, active: current === "dev" }]
    : [
        { id: "artists", label: copy.artists, href: "/creators", ready: true, active: current === "artists" },
        { id: "events", label: copy.events, href: "/events", ready: true, active: current === "events" },
      ];
  let subTabs: SubTab[] = [];

  const requestCount = Object.keys(scoutApplications).length;

  if (isDevFull) {
    // Developer mode shows ONLY the verification queue home; use the top Dev Mode bar to cycle Artist / Business.
  } else if (session?.role === "business") {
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
    tabs.push(
      { id: "dashboard", label: copy.dashboard, href: "/dashboard", ready: true, active: current === "dashboard" },
      { id: "inbox", label: copy.offers, href: "/inbox", ready: true, active: current === "inbox", badge: unread },
      { id: "studio", label: copy.requests, href: "/studio/requests", ready: true, active: STUDIO_STEPS.includes(current), badge: requestCount },
    );
  }

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-20 shrink-0 border-b border-line/80 bg-wall/90 backdrop-blur-md">
        {session?.isDeveloper && <DevModeBar currentView={session.devView ?? "developer"} />}
        <div className={`${wrap} flex h-16 items-center justify-between gap-4 md:h-[4.25rem]`}>
          <Wordmark />
          <nav aria-label={copy.mainLabel} className="hidden gap-5 md:flex lg:gap-7">
            {tabs.map((tab) => (
              <TextTab
                key={tab.id}
                tab={tab}
                active={tab.active}
                className="border-b-2 border-transparent py-1.5 text-sm aria-[current=page]:border-ink"
              />
            ))}
          </nav>
          <Account user={session} onProfile={current === "profile"} />
        </div>
        {subTabs.length > 0 && (
          <nav aria-label={copy.stepsLabel} className="border-t border-line/70 bg-floor/80">
            <div className={`${wrap} flex gap-6 overflow-x-auto`}>
              {subTabs.map((tab) => (
                <TextTab
                  key={tab.id}
                  tab={tab}
                  active={tab.id === current}
                  quietBadge={tab.id === "requests"}
                  className="min-h-10 shrink-0 text-xs uppercase tracking-wider aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-ink aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                />
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="flex flex-1 flex-col">{role === "public" || user ? children : null}</main>

      <nav
        aria-label={copy.mainLabel}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-wall/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className={`grid h-16 ${COLUMNS[tabs.length] ?? "grid-cols-5"}`}>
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

function DevModeBar({ currentView }: { currentView: DevView }) {
  const { tr, say } = usePhrases();
  const { switchDevMode } = useSession();
  const store = useStore();
  const router = useRouter();

  async function select(mode: DevView) {
    if (mode === currentView) return;
    const updated = await switchDevMode(mode);
    if (!updated) return;
    if ((mode === "developer" || mode === "creator") && !store.verifiedProfile) {
      await store.completeVerification(DEV_PROFILE).catch(() => undefined);
    }
    if (mode === "developer") router.push("/dev");
    else if (mode === "business") router.push("/studio/brief");
    else if (mode === "creator") router.push("/creators");
  }

  return (
    <div className="bg-ink text-white">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs`}>
        <span className="font-bold tracking-wide text-key">DEV MODE · regele</span>
        <div className="flex items-center gap-1" role="group" aria-label={tr("Switch developer preview mode")}>
          {DEV_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => select(m.id)}
              className={`rounded-full px-3 py-1 font-semibold transition-colors ${
                currentView === m.id ? "bg-key text-ink" : "text-white/80 hover:bg-white/15 hover:text-white"
              }`}
            >
              {say(m.label)}
            </button>
          ))}
        </div>
      </div>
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

const accountLink =
  "inline-flex min-h-11 min-w-8 shrink-0 items-center justify-center font-semibold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink";

function Account({ user, onProfile }: { user: SessionUser | null | undefined; onProfile: boolean }) {
  const router = useRouter();
  const { setUser } = useSession();
  const store = useStore();
  const copy = t(store.lang).nav;

  async function logout() {
    await post("/api/auth/logout", {}).catch(() => undefined);
    store.clearAccount();
    setUser(null);
    router.replace("/login");
  }

  return (
    <div className="flex min-w-0 items-center gap-2 text-sm sm:gap-4">
      <LanguageSelect />
      {user === null && (
        <Link href="/login" className={accountLink}>
          {copy.logIn}
        </Link>
      )}
      {user && (
        <>
          {user.role === "creator" && (user.listed || store.verifiedProfile) ? (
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
