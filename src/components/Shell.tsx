"use client";

// Shared page frame:
// - Client side (default for everyone): Events, Artists, and Get Verified.
// - Verified Artist side: keeps full Client access + unlocks the separate Studio (Business) tab.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { CheckIcon, Wordmark, wrap } from "./ui";

export type Step = "events" | "artists" | "verify" | "studio" | "requests" | "brief" | "casting" | "campaign";

const STUDIO_STEPS: Step[] = ["studio", "requests", "brief", "casting", "campaign"];

const ICONS = {
  events: <path d="M4 7h16v12H4zM8 3v4M16 3v4M4 11h16" />,
  artists: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0" />,
  verify: <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zM9.5 12l1.8 1.8L15 10" />,
  studio: <path d="M4 10v4h3l9 5V5l-9 5H4zM19.5 9.5v5M8 14.5l1.5 5" />,
} as const;

export function Shell({ current, children }: { current: Step; children: React.ReactNode }) {
  const router = useRouter();
  const { accountRole, verifiedProfile, brief, picked, tickets, scoutApplications, setAccountRole, logoutArtist } =
    useStore();
  const isArtist = accountRole === "artist" && Boolean(verifiedProfile);
  const inStudio = STUDIO_STEPS.includes(current);
  const requestCount = Object.keys(scoutApplications).length;

  function handleLogout() {
    logoutArtist();
    if (inStudio) router.push("/");
  }

  const topNav = isArtist
    ? [
        { id: "events" as const, label: "Events", href: "/", active: current === "events", icon: ICONS.events },
        { id: "artists" as const, label: "Artists", href: "/artists", active: current === "artists", icon: ICONS.artists },
        { id: "studio" as const, label: "Artist Studio", href: "/studio", active: inStudio, icon: ICONS.studio },
      ]
    : [
        { id: "events" as const, label: "Events", href: "/", active: current === "events", icon: ICONS.events },
        { id: "artists" as const, label: "Artists", href: "/artists", active: current === "artists", icon: ICONS.artists },
        { id: "verify" as const, label: "Get Verified", href: "/verify", active: current === "verify", icon: ICONS.verify },
      ];

  const studioTabs = [
    { id: "studio" as const, label: "Scouts & Opening Acts", href: "/studio", ready: true },
    {
      id: "requests" as const,
      label: requestCount > 0 ? `Messages & Requests (${requestCount})` : "Messages & Requests",
      href: "/studio/requests",
      ready: true,
    },
    { id: "brief" as const, label: "Campaign Brief", href: "/studio/brief", ready: true },
    { id: "casting" as const, label: "Casting", href: "/casting", ready: Boolean(brief) },
    { id: "campaign" as const, label: "Campaign", href: "/campaign", ready: Boolean(brief) && picked.length > 0 },
  ];

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="shrink-0 border-b border-line/70 bg-wall">
        <div className={`${wrap} flex h-16 items-center justify-between gap-4 md:h-20`}>
          <div className="flex items-center gap-8">
            <Wordmark />
            <nav aria-label="Main navigation" className="hidden gap-7 md:flex">
              {topNav.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className="border-b-[3px] border-transparent py-1 font-semibold text-soft hover:text-ink aria-[current=page]:border-ink aria-[current=page]:text-ink"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {tickets.length > 0 && (
              <Link
                href="/#my-tickets"
                className="hidden rounded-full bg-floor px-3 py-1.5 text-xs font-semibold text-ink hover:bg-line/70 sm:inline-flex"
              >
                {tickets.reduce((sum, t) => sum + t.quantity, 0)} ticket
                {tickets.reduce((sum, t) => sum + t.quantity, 0) === 1 ? "" : "s"}
              </Link>
            )}

            {isArtist && verifiedProfile ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 rounded-full bg-key px-3 py-1.5 text-xs font-bold text-ink"
                  title="Verified Artist account — Business Studio unlocked"
                >
                  <CheckIcon className="size-3.5" />
                  <span className="max-w-[9rem] truncate">{verifiedProfile.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setAccountRole("client")}
                  className="hidden text-xs font-semibold text-soft underline decoration-ink/25 underline-offset-4 hover:text-ink sm:inline"
                >
                  Client view
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full border border-ink/20 px-2.5 py-1 text-xs font-semibold text-soft hover:border-alert hover:text-alert"
                >
                  Log out
                </button>
              </div>
            ) : verifiedProfile ? (
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full bg-floor px-3 py-1.5 text-xs font-semibold text-soft sm:inline">
                  Client view
                </span>
                <button
                  type="button"
                  onClick={() => setAccountRole("artist")}
                  className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#52203f]"
                >
                  Artist Studio
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full border border-ink/20 px-2.5 py-1 text-xs font-semibold text-soft hover:border-alert hover:text-alert"
                >
                  Log out
                </button>
              </div>
            ) : (
              <Link
                href="/verify"
                className="inline-flex items-center gap-1.5 rounded-full bg-floor px-3 py-1.5 text-xs font-semibold text-ink hover:bg-key"
              >
                <span>Client</span>
                <span className="text-soft">·</span>
                <span className="underline decoration-ink/30 underline-offset-2">Verify as artist</span>
              </Link>
            )}
          </div>
        </div>

        {/* Business sub-navigation shown only inside the Artist Studio branch */}
        {inStudio && (
          <div className="border-t border-line/70 bg-floor/70">
            <nav aria-label="Artist Studio navigation" className={`${wrap} flex gap-6 overflow-x-auto py-2.5 text-sm`}>
              {studioTabs.map((tab) =>
                tab.ready ? (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    aria-current={tab.id === current ? "page" : undefined}
                    className="whitespace-nowrap font-semibold text-soft hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                  >
                    {tab.label}
                  </Link>
                ) : (
                  <span key={tab.id} className="whitespace-nowrap font-semibold text-soft/45">
                    {tab.label}
                  </span>
                ),
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-wall pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid h-16 grid-cols-3">
          {topNav.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className="flex flex-col items-center justify-center gap-0.5 text-xs font-semibold text-soft aria-[current=page]:text-ink"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {item.icon}
              </svg>
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
