"use client";

// Page frame for every signed-in screen: tabs along the top on desktop, a tab bar at the bottom on phones.
// - Creator: Dashboard, Offers, Requests, Events, Creators.
// - Business: Dashboard, Campaigns, Creators, Events. Campaigns has its own row of numbered steps.
// - Developer only: compact mode switcher to preview Developer, Artist, Business, or Client.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { useRequireRole, useSession, type Access } from "@/lib/session";
import { DEV_PROFILE, post, useStore } from "@/lib/store";
import type { DevView, SessionUser } from "@/lib/types";
import { LanguageSelect } from "./LanguageSelect";
import { CheckIcon, Thumb, Wordmark, wrap } from "./ui";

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
const STUDIO_STEPS: Step[] = ["studio", "requests"];

const ICONS = {
  events: <path d="M4 7h16v12H4zM8 3v4M16 3v4M4 11h16" />,
  artists: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />,
  dashboard: <path d="M4 20V11M9.5 20V5M15 20v-7M20.5 20V8M3 20.5h18" />,
  campaigns: <path d="M4 10v4h3l9 5V5l-9 5H4zM19.5 9.5v5M8 14.5l1.5 5" />,
  inbox: <path d="M3.5 13.5L6 5h12l2.5 8.5V19h-17zM3.5 13.5H9a3 3 0 006 0h5.5" />,
  studio: <path d="M9 18V5.5l10-2V16M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />,
  verify: <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zM9.5 12l1.8 1.8L15 10" />,
} as const;

type Tab = { id: keyof typeof ICONS; label: string; href: string; ready: boolean; active: boolean; /** New things to look at. */ badge?: number; /** Just how many there are. */ count?: number };
type SubTab = { id: Step; label: string; href: string; ready: boolean; done: boolean };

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

  // Your own work first, then the places to browse.
  const browse: Tab[] = [
    { id: "artists", label: copy.artists, href: "/creators", ready: true, active: current === "artists" },
    { id: "events", label: copy.events, href: "/events", ready: true, active: current === "events" },
  ];
  const dashboard: Tab = { id: "dashboard", label: copy.dashboard, href: "/dashboard", ready: true, active: current === "dashboard" };
  const requestCount = Object.keys(scoutApplications).length;

  let tabs: Tab[] = browse;
  let steps: SubTab[] = [];

  if (isDevFull) {
    // Developer mode shows ONLY the verification queue home; use the top Dev Mode bar to cycle Artist / Business.
    tabs = [{ id: "verify", label: tr("Review Queue"), href: "/dev", ready: true, active: current === "dev" }];
  } else if (session?.role === "business") {
    tabs = [
      dashboard,
      { id: "campaigns", label: copy.campaigns, href: "/studio/brief", ready: true, active: CAMPAIGN_STEPS.includes(current), badge: unread },
      ...browse,
    ];
    if (CAMPAIGN_STEPS.includes(current)) {
      steps = [
        { id: "brief", label: copy.brief, href: "/studio/brief", ready: true, done: Boolean(brief) },
        { id: "casting", label: copy.casting, href: "/casting", ready: Boolean(brief), done: Boolean(brief) && picked.length > 0 },
        { id: "campaign", label: copy.campaign, href: "/campaign", ready: Boolean(brief) && picked.length > 0, done: false },
      ];
    }
  } else if (session?.role === "creator") {
    tabs = [
      dashboard,
      { id: "inbox", label: copy.offers, href: "/inbox", ready: true, active: current === "inbox", badge: unread },
      { id: "studio", label: copy.requests, href: "/studio/requests", ready: true, active: STUDIO_STEPS.includes(current), count: requestCount },
      ...browse,
    ];
  }

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="relative z-40 shrink-0 bg-wall">
        {session?.isDeveloper && <DevModeBar currentView={session.devView ?? "developer"} />}
        <div className={`${wrap} flex h-16 items-center justify-between gap-6`}>
          <div className="flex h-full items-center gap-8 lg:gap-12">
            <Wordmark />
            <nav aria-label={copy.mainLabel} className="hidden h-full gap-1 md:flex lg:gap-2">
              {tabs.map((tab) => (
                <Link
                  key={tab.id}
                  href={tab.href}
                  aria-current={tab.active ? "page" : undefined}
                  className="inline-flex h-full items-center gap-2 border-y-4 border-transparent px-2.5 font-semibold whitespace-nowrap text-soft hover:text-ink aria-[current=page]:border-b-ink aria-[current=page]:text-ink lg:px-3"
                >
                  {tab.label}
                  <Badge count={tab.badge} />
                  {Boolean(tab.count) && <span className="text-sm tabular-nums">{tab.count}</span>}
                </Link>
              ))}
            </nav>
          </div>
          <Account user={session} onProfile={current === "profile"} />
        </div>
        {steps.length > 0 && (
          <nav aria-label={copy.stepsLabel} className="bg-floor">
            <div className={`${wrap} relative flex items-stretch justify-between gap-2 overflow-x-auto [scrollbar-width:none] max-md:text-[0.9rem] md:gap-4`}>
              <ol className="flex">
                {steps.map((step, i) => {
                  const here = step.id === current;
                  const inner = (
                    <>
                      <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-sm tabular-nums ${here ? "bg-ink text-white" : step.done ? "bg-key text-ink" : "ring-[1.5px] ring-current"}`}>
                        {step.done && !here ? <CheckIcon className="size-3.5" /> : i + 1}
                      </span>
                      {step.label}
                    </>
                  );
                  const cls = "inline-flex min-h-12 items-center gap-1.5 pr-3 font-semibold whitespace-nowrap md:gap-2 md:pr-8";
                  return (
                    <li key={step.id}>
                      {step.ready ? (
                        <Link href={step.href} aria-current={here ? "step" : undefined} className={`${cls} ${here ? "text-ink" : "text-soft hover:text-ink"}`}>
                          {inner}
                        </Link>
                      ) : (
                        <span aria-disabled="true" className={`${cls} text-soft/60`}>
                          {inner}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              <Link
                href="/campaigns"
                aria-current={current === "campaigns" ? "page" : undefined}
                className="inline-flex min-h-12 items-center gap-1.5 font-semibold whitespace-nowrap text-soft hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
              >
                {copy.sent}
                <Badge count={unread} />
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex flex-1 flex-col">{role === "public" || user ? children : null}</main>

      <nav
        aria-label={copy.mainLabel}
        className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-ink bg-wall pb-[env(safe-area-inset-bottom)] md:hidden"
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
    if (mode === "developer" || mode === "creator") {
      if (!store.verifiedProfile) store.completeVerification(DEV_PROFILE);
    }
    const updated = await switchDevMode(mode);
    if (!updated) return;
    if (mode === "developer") router.push("/dev");
    else if (mode === "business") router.push("/studio/brief");
    else if (mode === "creator") router.push("/creators");
  }

  return (
    <div className="bg-ink text-white">
      <div className={`${wrap} flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs`}>
        <span className="font-bold">DEV MODE · regele</span>
        <div className="flex items-center gap-1" role="group" aria-label={tr("Switch developer preview mode")}>
          {DEV_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => select(m.id)}
              className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                currentView === m.id ? "bg-white text-ink" : "text-white/80 hover:bg-white/15 hover:text-white"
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

/** Who you are, and the way out. On a menu, so the bar has room to breathe on phones. */
function Account({ user, onProfile }: { user: SessionUser | null | undefined; onProfile: boolean }) {
  const { tr } = usePhrases();
  const router = useRouter();
  const { setUser } = useSession();
  const store = useStore();
  const copy = t(store.lang).nav;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  async function logout() {
    setOpen(false);
    await post("/api/auth/logout", {}).catch(() => undefined);
    store.clearAccount();
    setUser(null);
    router.replace("/login");
  }

  const item = "flex min-h-11 w-full items-center px-4 text-left font-semibold hover:bg-floor";

  return (
    <div className="flex items-center gap-3">
      <LanguageSelect />
      {user === null && (
        <Link href="/login" className="inline-flex min-h-11 items-center font-semibold underline decoration-ink/35 decoration-2 underline-offset-4 hover:decoration-ink">
          {copy.logIn}
        </Link>
      )}
      {user && (
        <div ref={box} className="relative">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={tr("Your account, {name}", { name: user.username })}
            className="flex min-h-11 items-center gap-2 font-semibold"
          >
            {user.creatorId ? (
              <Thumb id={user.creatorId} className="size-10" />
            ) : (
              <span className="display flex size-10 items-center justify-center bg-stage text-lg uppercase" aria-hidden="true">
                {user.username[0]}
              </span>
            )}
            <svg viewBox="0 0 24 24" className={`size-4 transition-transform max-sm:hidden ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
          {open && (
            <div className="absolute top-full right-0 z-50 mt-2 w-60 border-[1.5px] border-ink bg-wall py-1.5">
              <p className="truncate border-b border-line px-4 pt-1.5 pb-2.5 text-soft">{user.username}</p>
              {user.role === "creator" && (
                <Link href="/profile" onClick={() => setOpen(false)} aria-current={onProfile ? "page" : undefined} className={item}>
                  {copy.myProfile}
                </Link>
              )}
              {user.role === "creator" && !store.verifiedProfile && (
                <Link href="/verify" onClick={() => setOpen(false)} className={item}>
                  {copy.getVerified}
                </Link>
              )}
              <button type="button" onClick={logout} className={item}>
                {copy.logOut}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
