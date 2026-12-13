"use client";

// The first page after login, for both kinds of account.
// Businesses: money spent, revenue, views from paid posts, and the creators they worked with.
// Creators: money earned, views from paid posts, offers, and the businesses they partnered with.
// One period filter at the top (a month, or all six) scopes every number on the page.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MonthBars } from "@/components/MonthBars";
import { Shell } from "@/components/Shell";
import { Thumb, button, textLink, wrap } from "@/components/ui";
import { getEvent } from "@/data/events";
import { compact, euro, euroCompact, monthName } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { translate, usePhrases, type Phrase } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { BusinessStats, CreatorStats, PartnerMonth } from "@/lib/types";
import { useTilt } from "@/lib/use-tilt";

type Stats = BusinessStats | CreatorStats;
const ALL = "all";

export default function DashboardPage() {
  const { lang, tr, say } = usePhrases();
  const { user } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    if (user.role === "creator" && !user.listed) {
      router.replace("/profile");
      return;
    }
    getJson<{ stats: Stats }>("/api/stats")
      .then(({ stats }) => {
        setStats(stats);
        // Start on this month.
        setPeriod((p) => p || stats.months[stats.months.length - 1].month);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load your dashboard."));
  }, [user, router]);

  const months = stats?.months.map((m) => m.month) ?? [];
  const selected = period === ALL ? months : [period];
  const toggle = (m: string) => setPeriod((p) => (p === m ? ALL : m));

  return (
    <Shell current="dashboard" role="any">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">{tr("Dashboard")}</h1>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {say(error)}
          </p>
        )}
        {!stats && !error && <div role="status" className="mt-8 h-96 animate-pulse rounded-xl bg-floor" />}

        {stats && (
          <>
            <div role="group" aria-label={tr("Period")} className="mt-6 flex flex-wrap gap-1.5 md:mt-8">
              {[...months, ALL].map((m) => (
                <button
                  key={m}
                  aria-pressed={period === m}
                  onClick={() => setPeriod(m)}
                  className="min-h-11 rounded-full border-[1.5px] border-ink/20 px-4 text-sm font-semibold text-soft transition-[background-color,border-color,color,transform] duration-250 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-0.5 hover:border-ink hover:text-ink active:translate-y-[2px] active:scale-95 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
                >
                  {m === ALL ? tr("Last 6 months") : monthName(m, false, lang)}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-soft">
              {period === ALL
                ? tr("Showing {from} to {to}.", { from: monthName(months[0], true, lang), to: monthName(months[months.length - 1], true, lang) })
                : tr("Showing {month}.", { month: monthName(period, true, lang) })}{" "}
              {tr("Click a month in any chart to jump to it.")}
            </p>

            {stats.role === "business" ? (
              <BusinessView stats={stats} selected={selected} single={period !== ALL} onSelect={toggle} />
            ) : (
              <CreatorView stats={stats} selected={selected} single={period !== ALL} onSelect={toggle} />
            )}
          </>
        )}
      </div>
    </Shell>
  );
}

type ViewProps<S> = { stats: S; selected: string[]; single: boolean; onSelect: (m: string) => void };

function BusinessView({ stats, selected, single, onSelect }: ViewProps<BusinessStats>) {
  const { lang, tr, say, day } = usePhrases();
  const { user } = useSession();
  const store = useStore();
  const mySponsorships = Object.values(store.sponsorships).filter((s) => s.businessId === user?.id);
  const sum = (k: "spent" | "revenue" | "views") => stats.months.filter((m) => selected.includes(m.month)).reduce((s, m) => s + m[k], 0);
  const prev = previous(stats.months, selected, single);
  const creators = stats.creators
    .map((c) => ({ ...c, t: total(c.byMonth, selected) }))
    .filter((c) => c.t.offers > 0 || c.t.posted > 0)
    .sort((a, b) => b.t.money - a.t.money || b.t.offers - a.t.offers);
  const spent = sum("spent");
  const revenue = sum("revenue");
  const views = sum("views");
  const cpm = views > 0 && spent > 0 ? spent / (views / 1000) : null;
  const roiPct = spent > 0 && revenue > 0 ? Math.round(((revenue - spent) / spent) * 100) : null;

  return (
    <>
      {stats.missingRevenue.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border-[1.5px] border-ink p-4 md:p-5">
          <p className="leading-snug">
            <span className="font-bold">{tr("How did {product} sell?", { product: stats.missingRevenue[0].product })}</span>{" "}
            {stats.missingRevenue.length > 1
              ? tr("{n} campaigns have posts but no revenue yet.", { n: stats.missingRevenue.length })
              : tr("This campaign has posts but no revenue yet.")}
          </p>
          <Link href={`/campaigns/${stats.missingRevenue[0].id}#revenue`} className={button.ink}>
            {tr("Add revenue")}
          </Link>
        </div>
      )}

      <section aria-label={tr("Totals")} className="mt-8 grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <Hero label={tr("Money spent")} value={euro(spent)} delta={prev && delta(spent, prev.spent, euro, prev.month, lang)} note={stats.committed > 0 ? tr("Plus {amount} promised right now to creators who haven't posted yet", { amount: euro(stats.committed) }) : tr("Paid when a creator's post goes live")} />
        <Tile
          i={1}
          label={tr("Revenue")}
          value={euroCompact(revenue)}
          delta={prev && delta(revenue, prev.revenue, euroCompact, prev.month, lang)}
          note={
            spent > 0 && revenue > 0 && roiPct !== null
              ? `${tr("{x}× what you spent", { x: (revenue / spent).toFixed(1) })} (${roiPct >= 0 ? "+" : ""}${roiPct}% ROI)`
              : tr("Entered per campaign")
          }
        />
        <Tile
          i={2}
          label={tr("Views from paid posts")}
          value={compact(views)}
          delta={prev && delta(views, prev.views, compact, prev.month, lang)}
          note={cpm !== null ? `€${cpm.toFixed(2)} CPM / 1K · vs ~€18 avg` : undefined}
        />
        <Tile i={3} label={tr("Creators you worked with")} value={String(creators.length)} note={tr("Sent at least one offer")} />
      </section>

      <section aria-label={tr("By month")} className="stagger-grid mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MonthBars title={tr("Money spent")} data={series(stats.months, "spent")} format={euro} axis={euroCompact} selected={selected} onSelect={onSelect} />
        <MonthBars title={tr("Revenue")} data={series(stats.months, "revenue")} format={euro} axis={euroCompact} selected={selected} onSelect={onSelect} />
        <MonthBars title={tr("Views from paid posts")} data={series(stats.months, "views")} format={(n) => n.toLocaleString("en-GB")} axis={compact} selected={selected} onSelect={onSelect} />
        <MonthBars title={tr("Creators you worked with")} data={series(stats.months, "creators")} format={String} axis={(n) => (Number.isInteger(n) ? String(n) : "")} selected={selected} onSelect={onSelect} />
      </section>

      <TableView
        rows={stats.months.map((m) => [monthName(m.month, true, lang), euro(m.spent), euro(m.revenue), m.views.toLocaleString("en-GB"), String(m.creators)])}
        head={[tr("Month"), tr("Spent"), tr("Revenue"), tr("Views"), tr("Creators")]}
      />

      <section aria-labelledby="creators" className="mt-12">
        <h2 id="creators" className="display text-[clamp(2.6rem,4.4vw,4rem)]">
          {tr("Creators you worked with")}
        </h2>
        {creators.length === 0 ? (
          <Empty text={tr("No offers in this period.")} action={<Link href="/studio/brief" className={textLink}>{tr("Write a brief")}</Link>} />
        ) : (
          <PeopleTable
            head={[tr("Creator"), tr("Offers"), tr("Posts"), tr("Paid"), tr("Views"), tr("Latest")]}
            rows={creators.map((c) => ({
              key: c.id,
              who: (
                <span className="flex items-center gap-3">
                  <Thumb id={c.id} className="size-11" />
                  <span>
                    <span className="block font-bold">{c.name}</span>
                    <span className="block text-sm text-soft">{say(c.niche)}</span>
                  </span>
                </span>
              ),
              cells: [String(c.t.offers), String(c.t.posted), euro(c.t.money), c.t.views.toLocaleString("en-GB"), tr(LATEST[c.lastStatus])],
            }))}
          />
        )}
      </section>

      {mySponsorships.length > 0 && (
        <section aria-labelledby="sponsorships" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="sponsorships" className="display text-[clamp(2.6rem,4.4vw,4rem)]">
              {tr("Sponsored opening slots")}
            </h2>
          </div>
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {mySponsorships.map((sp) => {
              const ev = getEvent(sp.eventId);
              return (
                <li key={sp.id} className="card-lift rounded-xl border border-line bg-wall p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-soft">
                        {ev ? `${day(ev.date)} · ${ev.venue}, ${say(ev.city)}` : sp.eventId}
                      </p>
                      <p className="mt-1 text-lg font-bold">{ev?.title ?? sp.eventId}</p>
                      <p className="text-sm text-soft">
                        {sp.brandName} · {sp.product}
                      </p>
                    </div>
                    <span className="rounded-full bg-key px-3 py-1 text-sm font-bold tabular-nums text-ink">
                      {euro(sp.amountEur)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-soft">{say(sp.deliverable)}</p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs">
                    {sp.perkCode ? (
                      <span>
                        {tr("Fan perk code:")}{" "}
                        <strong className="rounded bg-ink px-2 py-0.5 font-mono text-white">{sp.perkCode}</strong>
                      </span>
                    ) : (
                      <span className="text-soft">{tr("Artist fee guaranteed")}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => store.cancelSponsorship(sp.eventId).catch(() => {})}
                      className="font-semibold text-soft underline decoration-soft/40 underline-offset-2 hover:text-alert"
                    >
                      {tr("Withdraw")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function CreatorView({ stats, selected, single, onSelect }: ViewProps<CreatorStats>) {
  const { lang, tr, day } = usePhrases();
  const sum = (k: "earned" | "views" | "offers") => stats.months.filter((m) => selected.includes(m.month)).reduce((s, m) => s + m[k], 0);
  const prev = previous(stats.months, selected, single);
  const partners = stats.partners
    .map((p) => ({ ...p, t: total(p.byMonth, selected) }))
    .filter((p) => p.t.offers > 0 || p.t.posted > 0)
    .sort((a, b) => b.t.money - a.t.money || b.t.offers - a.t.offers);
  const partnered = partners.filter((p) => p.t.posted > 0).length;
  const earned = sum("earned");

  return (
    <>
      {stats.toPost.length > 0 && (
        <section aria-labelledby="to-post" className="mt-8 rounded-xl border-[1.5px] border-ink p-4 md:p-5">
          <h2 id="to-post" className="font-bold">
            {tr("Posted already? Add the link to get it counted")}
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {stats.toPost.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <span className="font-semibold">{o.brand}</span> · {o.product} · {euro(o.fee)} ·{" "}
                  {tr("post by {date}", { date: day(o.postBy) })}
                </span>
                <Link href={`/inbox/${o.id}#post`} className={button.ink}>
                  {tr("Mark as posted")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label={tr("Totals")} className="mt-8 grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <Hero label={tr("Money earned")} value={euro(earned)} delta={prev && delta(earned, prev.earned, euro, prev.month, lang)} note={tr("Counted when your post goes live")} />
        <Tile i={1} label={tr("Views from paid posts")} value={compact(sum("views"))} delta={prev && delta(sum("views"), prev.views, compact, prev.month, lang)} />
        <Tile i={2} label={tr("Offers")} value={String(sum("offers"))} delta={prev && delta(sum("offers"), prev.offers, String, prev.month, lang)} note={stats.pending > 0 ? tr("{n} waiting for your answer", { n: stats.pending }) : undefined} />
        <Tile i={3} label={tr("Businesses you partnered with")} value={String(partnered)} note={tr("You posted for them")} />
      </section>

      <section aria-label={tr("By month")} className="stagger-grid mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MonthBars title={tr("Money earned")} data={series(stats.months, "earned")} format={euro} axis={euroCompact} selected={selected} onSelect={onSelect} />
        <MonthBars title={tr("Views from paid posts")} data={series(stats.months, "views")} format={(n) => n.toLocaleString("en-GB")} axis={compact} selected={selected} onSelect={onSelect} />
        <MonthBars title={tr("Offers")} data={series(stats.months, "offers")} format={String} axis={(n) => (Number.isInteger(n) ? String(n) : "")} selected={selected} onSelect={onSelect} />
        <MonthBars title={tr("Businesses you partnered with")} data={series(stats.months, "partners")} format={String} axis={(n) => (Number.isInteger(n) ? String(n) : "")} selected={selected} onSelect={onSelect} />
      </section>

      <TableView
        rows={stats.months.map((m) => [monthName(m.month, true, lang), euro(m.earned), m.views.toLocaleString("en-GB"), String(m.offers), String(m.partners)])}
        head={[tr("Month"), tr("Earned"), tr("Views"), tr("Offers"), tr("Partners")]}
      />

      <section aria-labelledby="partners" className="mt-12">
        <h2 id="partners" className="display text-[clamp(2.6rem,4.4vw,4rem)]">
          {tr("Businesses")}
        </h2>
        {partners.length === 0 ? (
          <Empty text={tr("No offers in this period.")} action={<Link href="/profile" className={textLink}>{tr("Check your profile")}</Link>} />
        ) : (
          <PeopleTable
            head={[tr("Business"), tr("Offers"), tr("Posts"), tr("Earned"), tr("Views")]}
            rows={partners.map((p) => ({
              key: p.businessId,
              who: <span className="font-bold">{p.brands.join(", ")}</span>,
              cells: [String(p.t.offers), String(p.t.posted), euro(p.t.money), p.t.views.toLocaleString("en-GB")],
            }))}
          />
        )}
      </section>
    </>
  );
}

// ---------- pieces ----------

const LATEST: Record<string, Phrase> = {
  posted: "Posted",
  accepted: "Said yes",
  suggested: "Wants a change",
  declined: "Said no",
  pending: "Waiting",
};

function series<M extends { month: string }>(months: M[], key: keyof M) {
  return months.map((m) => ({ month: m.month, value: Number(m[key]) }));
}

function total(byMonth: Record<string, PartnerMonth>, months: string[]): PartnerMonth {
  const t = { offers: 0, posted: 0, money: 0, views: 0 };
  for (const m of months) {
    const v = byMonth[m];
    if (v) for (const k of Object.keys(t) as (keyof PartnerMonth)[]) t[k] += v[k];
  }
  return t;
}

/** The month before the selected one, when one month is selected and it isn't the oldest. */
function previous<M extends { month: string }>(months: M[], selected: string[], single: boolean): M | null {
  if (!single) return null;
  const i = months.findIndex((m) => m.month === selected[0]);
  return i > 0 ? months[i - 1] : null;
}

function delta(now: number, before: number, fmt: (n: number) => string, month: string, lang: Lang) {
  const d = now - before;
  if (d === 0) return translate(lang, "Same as {month}", { month: monthName(month, false, lang) });
  return `${d > 0 ? "↑" : "↓"} ${fmt(Math.abs(d))} ${translate(lang, "vs {month}", { month: monthName(month, false, lang) })}`;
}

function Hero({ label, value, delta, note }: { label: string; value: string; delta?: string | null; note?: string }) {
  const { ref, handlers } = useTilt<HTMLDivElement>(4);
  return (
    <div ref={ref} {...handlers} className="tilt rise rounded-xl bg-ink p-5 text-white md:p-6">
      <p className="font-semibold text-white/80">{label}</p>
      <p className="mt-2 text-[clamp(3rem,6vw,4.5rem)] leading-none font-semibold tracking-tight">{value}</p>
      {delta && <p className="mt-3 text-sm font-semibold">{delta}</p>}
      {note && <p className="mt-1 text-sm text-white/75">{note}</p>}
    </div>
  );
}

function Tile({ label, value, delta, note, i = 0 }: { label: string; value: string; delta?: string | null; note?: string; i?: number }) {
  const { ref, handlers } = useTilt<HTMLDivElement>(5);
  return (
    <div ref={ref} {...handlers} className="tilt rise rounded-xl bg-floor p-5 md:p-6" style={{ ["--i" as string]: i }}>
      <p className="font-semibold text-soft">{label}</p>
      <p className="mt-2 text-4xl leading-none font-semibold tracking-tight">{value}</p>
      {delta && <p className="mt-3 text-sm font-semibold">{delta}</p>}
      {note && <p className="mt-1 text-sm text-soft">{note}</p>}
    </div>
  );
}

function TableView({ head, rows }: { head: string[]; rows: string[][] }) {
  const { tr } = usePhrases();
  return (
    <details className="mt-4">
      <summary className={`${textLink} inline-flex min-h-11 items-center text-sm`}>{tr("Show the numbers as a table")}</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm tabular-nums">
          <thead>
            <tr className="border-b border-line text-left text-soft">
              {head.map((h, i) => (
                <th key={h} scope="col" className={`py-2 font-semibold ${i ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-b border-line">
                {r.map((c, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="py-2 text-left font-semibold">
                      {c}
                    </th>
                  ) : (
                    <td key={i} className="py-2 text-right">
                      {c}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function PeopleTable({ head, rows }: { head: string[]; rows: { key: string; who: React.ReactNode; cells: string[] }[] }) {
  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full min-w-[620px]">
        <thead>
          <tr className="border-b-2 border-ink text-left text-sm text-soft">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-2.5 font-semibold ${i ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-line">
              <th scope="row" className="py-3 pr-4 text-left font-normal">
                {r.who}
              </th>
              {r.cells.map((c, i) => (
                <td key={i} className="py-3 text-right tabular-nums">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty({ text, action }: { text: string; action: React.ReactNode }) {
  return (
    <p className="mt-6 rounded-xl bg-floor p-6 text-soft">
      {text} {action}
    </p>
  );
}
