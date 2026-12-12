"use client";

// The creator's profile: what businesses match against. A new creator fills it in once
// before they can be cast; everyone can come back and change it.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CharacterEditor } from "@/components/CharacterEditor";
import { Figure } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { button, wrap } from "@/components/ui";
import { INTEREST_LABEL, VIBE_LABEL, t } from "@/lib/i18n";
import { useLooks } from "@/lib/looks";
import { usePhrases } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import type { Creator } from "@/lib/types";
import { INTERESTS, PLATFORMS, PLATFORM_LABEL, VIBES } from "@/lib/vocab";

type Profile = Creator;

const input =
  "mt-1.5 block w-full rounded-md border-[1.5px] border-ink/25 bg-wall px-3 py-2.5 text-base hover:border-ink focus:border-ink focus:outline-none";
/** In the address while the character editor is open, so the phone's back button closes it. */
const EDITING = "#character";

export default function ProfilePage() {
  const { lang, tr, say } = usePhrases();
  const { user, refresh } = useSession();
  const { paperOf, ready } = useLooks();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wasListed, setWasListed] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const isCreator = user?.role === "creator";

  useEffect(() => {
    if (!isCreator) return;
    getJson<{ profile: Profile; listed: boolean }>("/api/creator/profile")
      .then(({ profile, listed }) => {
        setProfile(profile);
        setWasListed(listed);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load your profile."));
  }, [isCreator]);

  useEffect(() => {
    const read = () => setEditing(window.location.hash === EDITING);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  function closeEditor() {
    window.history.replaceState(null, "", window.location.pathname);
    setEditing(false);
    window.scrollTo(0, 0);
  }

  const set = (patch: Partial<Profile>) => {
    setSaved(false);
    setProfile((p) => (p ? { ...p, ...patch } : p));
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError("");
    try {
      const body: Partial<Profile> = { ...profile };
      delete body.id;
      const res = await fetch("/api/creator/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "We couldn't save your profile.");
      setProfile(json.profile);
      setSaved(true);
      await refresh();
      if (!wasListed) router.push("/inbox");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  }

  // The form's answers live in this component, so nothing typed is lost while the editor is open.
  if (editing && profile && ready) {
    return (
      <Shell current="profile" role="creator">
        <CharacterEditor id={profile.id} onClose={closeEditor} />
      </Shell>
    );
  }

  return (
    <Shell current="profile" role="creator">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        {!profile ? (
          error ? (
            <p role="alert" className="font-semibold text-alert">
              {say(error)}
            </p>
          ) : (
            <div role="status" className="h-64 animate-pulse rounded-xl bg-floor" />
          )
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
            <div>
              <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">{wasListed ? tr("Your profile") : tr("Get cast")}</h1>
              <p className="mt-5 max-w-[42ch] leading-relaxed text-soft">
                {wasListed
                  ? tr("This is what brands match against. Keep it true and you'll get offers that fit.")
                  : tr("Tell brands who you are and who follows you. Once you save, you show up in their casting and can get offers.")}
              </p>
              <div className="mt-8 flex max-w-[360px] items-center gap-4 lg:block">
                <div className="flex aspect-[4/5] w-28 shrink-0 items-end overflow-hidden rounded-xl lg:w-full" style={{ background: paperOf(profile.id) }}>
                  <Figure id={profile.id} className="block w-full" />
                </div>
                <a href={EDITING} aria-disabled={!ready} className={`${button.quiet} lg:mt-4 lg:w-full`}>
                  {tr("Change your character")}
                </a>
              </div>
            </div>

            <form onSubmit={save} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tr("Name")}>
                  <input className={input} required value={profile.name} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                <Field label={tr("Handle")}>
                  <input className={input} required value={profile.handle} onChange={(e) => set({ handle: e.target.value })} placeholder="@yourname" />
                </Field>
                <Field label={tr("What you make")}>
                  <input className={input} required value={profile.niche} onChange={(e) => set({ niche: e.target.value })} placeholder={tr("DJ and producer")} />
                </Field>
                <Field label={tr("City")}>
                  <input className={input} required value={profile.city} onChange={(e) => set({ city: e.target.value })} placeholder={tr("Bucharest")} />
                </Field>
                <Field label={tr("Country")}>
                  <input className={input} required value={profile.country} onChange={(e) => set({ country: e.target.value })} />
                </Field>
                <Field label={tr("Your usual fee (EUR)")} hint={tr("For one TikTok or Reel plus two stories.")}>
                  <input
                    className={input}
                    type="number"
                    inputMode="numeric"
                    min={50}
                    required
                    value={profile.fee || ""}
                    onChange={(e) => set({ fee: Math.round(Number(e.target.value)) || 0 })}
                  />
                </Field>
                <Field label={tr("Followers")}>
                  <input
                    className={input}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    required
                    value={profile.followers || ""}
                    onChange={(e) => set({ followers: Math.round(Number(e.target.value)) || 0 })}
                  />
                </Field>
                <Field label={tr("Engagement (%)")} hint={tr("Share of followers who react to a typical post.")}>
                  <input
                    className={input}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    step={0.1}
                    required
                    value={profile.engagement || ""}
                    onChange={(e) => set({ engagement: Number(e.target.value) || 0 })}
                  />
                </Field>
              </div>

              <fieldset>
                <legend className="font-semibold">{tr("Most of your fans are aged")}</legend>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    aria-label={tr("Youngest age")}
                    className={`${input} mt-0 w-20`}
                    type="number"
                    min={13}
                    max={99}
                    value={profile.audienceAge[0] || ""}
                    onChange={(e) => set({ audienceAge: [Number(e.target.value) || 0, profile.audienceAge[1]] })}
                  />
                  {t(lang).brief.to}
                  <input
                    aria-label={tr("Oldest age")}
                    className={`${input} mt-0 w-20`}
                    type="number"
                    min={13}
                    max={99}
                    value={profile.audienceAge[1] || ""}
                    onChange={(e) => set({ audienceAge: [profile.audienceAge[0], Number(e.target.value) || 0] })}
                  />
                </div>
              </fieldset>

              <Pills legend={tr("Where you post")} all={PLATFORMS} on={profile.platforms} label={(p) => PLATFORM_LABEL[p]} onChange={(platforms) => set({ platforms })} />
              <Pills legend={tr("What your content is about")} all={INTERESTS} on={profile.tags} label={(i) => INTEREST_LABEL[lang][i]} onChange={(tags) => set({ tags })} />
              <Pills legend={tr("What your fans are into")} all={INTERESTS} on={profile.audienceInterests} label={(i) => INTEREST_LABEL[lang][i]} onChange={(audienceInterests) => set({ audienceInterests })} />
              <Pills legend={tr("Your style")} all={VIBES} on={profile.vibe} label={(v) => VIBE_LABEL[lang][v]} onChange={(vibe) => set({ vibe })} />

              <Field label={tr("About you")} hint={tr("One or two sentences brands will read.")}>
                <textarea className={`${input} resize-none`} rows={3} required maxLength={300} value={profile.bio} onChange={(e) => set({ bio: e.target.value })} />
              </Field>

              {error && (
                <p role="alert" className="font-semibold text-alert">
                  {say(error)}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button className={`${button.primary} max-md:w-full`} disabled={saving}>
                  {saving ? tr("Saving…") : wasListed ? tr("Save profile") : tr("Save and get cast")}
                </button>
                {saved && (
                  <p role="status" className="font-semibold text-key-deep">
                    {tr("Saved")}
                  </p>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </Shell>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-soft">{hint}</span>}
    </label>
  );
}

function Pills<T extends string>({
  legend,
  all,
  on,
  onChange,
  label = (x) => x,
}: {
  legend: string;
  all: readonly T[];
  on: T[];
  onChange: (next: T[]) => void;
  label?: (x: T) => string;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {all.map((item) => {
          const checked = on.includes(item);
          return (
            <label
              key={item}
              className="inline-flex min-h-9 cursor-pointer items-center rounded-full border-[1.5px] border-ink/25 px-3 text-sm font-semibold hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={checked}
                onChange={() => onChange(checked ? on.filter((x) => x !== item) : [...on, item])}
              />
              {label(item)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
