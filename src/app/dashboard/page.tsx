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
import { PageTitle, Thumb, button, chip, textLink, wrap } from "@/components/ui";
import { getEvent } from "@/data/events";
import { compact, euro, euroCompact, monthName } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { translate, usePhrases, type Phrase } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { BusinessStats, CreatorStats, PartnerMonth } from "@/lib/types";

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
        <PageTitle
          title={tr("Dashboard")}
          aside={
            user &&
            (user.role === "business" ? (
              <Link href="/studio/brief" className={button.primary}>
                {tr("Write a brief")}
              </Link>
            ) : (
              <Link href="/inbox" className={button.primary}>
                {tr("See your offers")}
              </Link>
            ))
          }
        />

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {say(error)}
          </p>
        )}
        {!stats && !error && <div role="status" className="mt-8 h-96 animate-pulse bg-floor" />}

        {stats && (
          <>
            <div role="group" aria-label={tr("Period")} className="-mx-5 mt-8 flex gap-1.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
              {[...months, ALL].map((m) => (
                <button
                  key={m}
                  // On phones the row scrolls sideways: keep the chosen month in view.
                  ref={(el) => {
                    if (el && period === m && el.parentElement) el.parentElement.scrollLeft = el.offsetLeft - el.parentElement.clientWidth / 2 + el.clientWidth / 2;
                  }}
                  type="button"
                  aria-pressed={period === m} onClick={() => setPeriod(m)} className={chip}>
                  {m === ALL ? tr("Last 6 months") : monthName(m, false, lang)}
                </button>
              ))}
            </div>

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

  return (
    <>
      {stats.missingRevenue.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 bg-stage p-5">
          <p className="leading-snug">
            <span className="font-bold">{tr("How did {product} sell?", { product: stats.missingRevenue[0].product })}</span>{" "}
            {stats.missingRevenue.length > 1
              ? tr("{n} campaigns have posts but no revenue yet.", { n: stats.missingRevenue.length })
              : tr("This campaign has posts but no revenue yet.")}
          </p>
          <Link href={`/campaigns/${stats.missingRevenue[0].id}#revenue`} className={button.primary}>
            {tr("Add revenue")}
          </Link>
        </div>
      )}

      <section aria-label={tr("Totals")} className="mt-8 grid border-t-2 border-ink lg:grid-cols-2 lg:gap-x-14">
        <Metric
          label={tr("Money spent")}
          value={euro(spent)}
          delta={prev && delta(spent, prev.spent, euro, prev.month, lang)}
          note={stats.committed > 0 ? tr("Plus {amount} promised right now to creators who haven't posted yet", { amount: euro(stats.committed) }) : tr("Paid when a creator's post goes live")}
          chart={<MonthBars title={tr("Money spent")} data={series(stats.months, "spent")} format={euro} axis={euroCompact} selected={selected} onSelect={onSelect} />}
        />
        <Metric
          label={tr("Revenue")}
          value={euroCompact(revenue)}
          delta={prev && delta(revenue, prev.revenue, euroCompact, prev.month, lang)}
          note={spent > 0 && revenue > 0 ? tr("{x}× what you spent", { x: (revenue / spent).toFixed(1) }) : tr("Entered per campaign")}
          chart={<MonthBars title={tr("Revenue")} data={series(stats.months, "revenue")} format={euro} axis={euroCompact} selected={selected} onSelect={onSelect} />}
        />
        <Metric
          label={tr("Views from paid posts")}
          value={compact(sum("views"))}
          delta={prev && delta(sum("views"), prev.views, compact, prev.month, lang)}
          chart={<MonthBars title={tr("Views from paid posts")} data={series(stats.months, "views")} format={(n) => n.toLocaleString("en-GB")} axis={compact} selected={selected} onSelect={onSelect} />}
        />
        <Metric
          label={tr("Creators you worked with")}
          value={String(creators.length)}
          note={tr("Sent at least one offer")}
          chart={<MonthBars title={tr("Creators you worked with")} data={series(stats.months, "creators")} format={String} axis={wholeOnly} selected={selected} onSelect={onSelect} />}
        />
      </section>

      <TableView
        rows={stats.months.map((m) => [monthName(m.month, true, lang), euro(m.spent), euro(m.revenue), m.views.toLocaleString("en-GB"), String(m.creators)])}
        head={[tr("Month"), tr("Spent"), tr("Revenue"), tr("Views"), tr("Creators")]}
      />

      <section aria-labelledby="creators" className="mt-16">
        <h2 id="creators" className="display t2">
          {tr("Creators you worked with")}
        </h2>
        {creators.length === 0 ? (
          <Empty text={tr("No offers in this period.")} action={<Link href="/studio/brief" className={textLink}>{tr("Write a brief")}</Link>} />
        ) : (
          <PeopleTable
            onPhone={[2, 4]}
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

      <section aria-labelledby="sponsorships" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="sponsorships" className="display t2">
            {tr("Sponsored opening slots")}
          </h2>
          <Link href="/events" className={button.quiet}>
            {tr("See the concerts")}
          </Link>
        </div>
        {mySponsorships.length === 0 ? (
          <Empty
            text={tr("Pay a new artist's opening fee at a concert. They film content for you at the soundcheck.")}
          />
        ) : (
          <ul className="mt-6 border-t-2 border-ink">
            {mySponsorships.map((sp) => {
              const ev = getEvent(sp.eventId);
              return (
                <li key={sp.id} className="grid gap-x-8 gap-y-3 border-b border-line py-5 md:grid-cols-[1.2fr_1.4fr_auto] md:items-start">
                  <div>
                    <p className="display t3">{ev?.title ?? sp.eventId}</p>
                    {ev && (
                      <p className="mt-1.5 text-soft">
                        {day(ev.date)}, {ev.venue}, {say(ev.city)}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">
                      {sp.product} ({sp.brandName})
                    </p>
                    <p className="mt-1 text-soft">{say(sp.deliverable)}</p>
                    {sp.perkCode && (
                      <p className="mt-1">
                        {tr("Fan perk code:")} <strong>{sp.perkCode}</strong>
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-5 md:flex-col md:items-end md:gap-1">
                    <p className="display t3 tabular-nums">{euro(sp.amountEur)}</p>
                    <button type="button" onClick={() => store.cancelSponsorship(sp.eventId).catch(() => {})} className={`${textLink} min-h-11`}>
                      {tr("Withdraw")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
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
        <section aria-labelledby="to-post" className="mt-6 bg-stage p-5">
          <h2 id="to-post" className="display t3">
            {tr("Posted already? Add the link to get it counted")}
          </h2>
          <ul className="mt-3 divide-y divide-ink/20">
            {stats.toPost.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <span className="block font-bold">
                    {o.product} ({o.brand})
                  </span>
                  {tr("{fee}, post by {date}", { fee: euro(o.fee), date: day(o.postBy) })}
                </span>
                <Link href={`/inbox/${o.id}#post`} className={button.primary}>
                  {tr("Mark as posted")}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label={tr("Totals")} className="mt-8 grid border-t-2 border-ink lg:grid-cols-2 lg:gap-x-14">
        <Metric
          label={tr("Money earned")}
          value={euro(earned)}
          delta={prev && delta(earned, prev.earned, euro, prev.month, lang)}
          note={tr("Counted when your post goes live")}
          chart={<MonthBars title={tr("Money earned")} data={series(stats.months, "earned")} format={euro} axis={euroCompact} selected={selected} onSelect={onSelect} />}
        />
        <Metric
          label={tr("Views from paid posts")}
          value={compact(sum("views"))}
          delta={prev && delta(sum("views"), prev.views, compact, prev.month, lang)}
          chart={<MonthBars title={tr("Views from paid posts")} data={series(stats.months, "views")} format={(n) => n.toLocaleString("en-GB")} axis={compact} selected={selected} onSelect={onSelect} />}
        />
        <Metric
          label={tr("Offers")}
          value={String(sum("offers"))}
          delta={prev && delta(sum("offers"), prev.offers, String, prev.month, lang)}
          note={stats.pending > 0 ? tr("{n} waiting for your answer", { n: stats.pending }) : undefined}
          chart={<MonthBars title={tr("Offers")} data={series(stats.months, "offers")} format={String} axis={wholeOnly} selected={selected} onSelect={onSelect} />}
        />
        <Metric
          label={tr("Businesses you partnered with")}
          value={String(partnered)}
          note={tr("You posted for them")}
          chart={<MonthBars title={tr("Businesses you partnered with")} data={series(stats.months, "partners")} format={String} axis={wholeOnly} selected={selected} onSelect={onSelect} />}
        />
      </section>

      <TableView
        rows={stats.months.map((m) => [monthName(m.month, true, lang), euro(m.earned), m.views.toLocaleString("en-GB"), String(m.offers), String(m.partners)])}
        head={[tr("Month"), tr("Earned"), tr("Views"), tr("Offers"), tr("Partners")]}
      />

      <section aria-labelledby="partners" className="mt-16">
        <h2 id="partners" className="display t2">
          {tr("Businesses")}
        </h2>
        {partners.length === 0 ? (
          <Empty text={tr("No offers in this period.")} action={<Link href="/profile" className={textLink}>{tr("Check your profile")}</Link>} />
        ) : (
          <PeopleTable
            onPhone={[0, 2]}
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

const wholeOnly = (n: number) => (Number.isInteger(n) ? String(n) : "");

/** One number and how it moved over six months, side by side. */
function Metric({ label, value, delta, note, chart }: { label: string; value: string; delta?: string | null; note?: string; chart: React.ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-5 border-b border-line py-7 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
      <div>
        <h2 className="font-semibold">{label}</h2>
        <p className="display mt-2 text-[clamp(2.6rem,4vw,3.6rem)] tabular-nums">{value}</p>
        {delta && <p className="mt-3 font-semibold">{delta}</p>}
        {note && <p className="mt-1 text-[0.95rem] leading-snug text-soft">{note}</p>}
      </div>
      <div className="max-w-[26rem] sm:justify-self-end sm:w-full">{chart}</div>
    </div>
  );
}

function TableView({ head, rows }: { head: string[]; rows: string[][] }) {
  const { tr } = usePhrases();
  return (
    <details className="mt-4">
      <summary className={`${textLink} inline-flex min-h-11 items-center`}>{tr("Show the numbers as a table")}</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[480px] tabular-nums">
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

/** Phones show the columns listed in onPhone; the rest need a wider screen. */
function PeopleTable({ head, rows, onPhone }: { head: string[]; rows: { key: string; who: React.ReactNode; cells: string[] }[]; onPhone: number[] }) {
  return (
    <div className="mt-6">
      <table className="w-full">
        <thead>
          <tr className="border-b-2 border-ink text-left text-soft">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-2.5 font-semibold ${i ? "pl-4 text-right" : ""} ${i > 0 && !onPhone.includes(i - 1) ? "max-md:hidden" : ""}`}>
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
                <td key={i} className={`py-3 pl-4 text-right tabular-nums ${onPhone.includes(i) ? "" : "max-md:hidden"}`}>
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

function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <p className="mt-5 max-w-[60ch] border-t-2 border-ink pt-5 text-lg leading-relaxed">
      {text} {action}
    </p>
  );
}
