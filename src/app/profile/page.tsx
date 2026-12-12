"use client";

// The creator's profile: what businesses match against. A new creator fills it in once
// before they can be cast; everyone can come back and change it.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Figure, paperOf } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { button, wrap } from "@/components/ui";
import { getJson, useSession } from "@/lib/session";
import type { Creator } from "@/lib/types";
import { INTERESTS, PLATFORMS, PLATFORM_LABEL, VIBES } from "@/lib/vocab";

type Profile = Omit<Creator, "photo">;

const input =
  "mt-1.5 block w-full rounded-md border-[1.5px] border-ink/25 bg-wall px-3 py-2.5 text-base hover:border-ink focus:border-ink focus:outline-none";

export default function ProfilePage() {
  const { user, refresh } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [wasListed, setWasListed] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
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

  return (
    <Shell current="profile" role="creator">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        {!profile ? (
          error ? (
            <p role="alert" className="font-semibold text-alert">
              {error}
            </p>
          ) : (
            <div role="status" className="h-64 animate-pulse rounded-xl bg-floor" />
          )
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
            <div>
              <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">{wasListed ? "Your profile" : "Get cast"}</h1>
              <p className="mt-5 max-w-[42ch] leading-relaxed text-soft">
                {wasListed
                  ? "This is what brands match against. Keep it true and you'll get offers that fit."
                  : "Tell brands who you are and who follows you. Once you save, you show up in their casting and can get offers."}
              </p>
              <div className="mt-8 hidden aspect-[4/5] max-w-[360px] items-end overflow-hidden rounded-xl lg:flex" style={{ background: paperOf(profile.id) }}>
                <Figure id={profile.id} className="block w-full" />
              </div>
            </div>

            <form onSubmit={save} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name">
                  <input className={input} required value={profile.name} onChange={(e) => set({ name: e.target.value })} />
                </Field>
                <Field label="Handle">
                  <input className={input} required value={profile.handle} onChange={(e) => set({ handle: e.target.value })} placeholder="@yourname" />
                </Field>
                <Field label="What you make">
                  <input className={input} required value={profile.niche} onChange={(e) => set({ niche: e.target.value })} placeholder="DJ and producer" />
                </Field>
                <Field label="City">
                  <input className={input} required value={profile.city} onChange={(e) => set({ city: e.target.value })} placeholder="Bucharest" />
                </Field>
                <Field label="Country">
                  <input className={input} required value={profile.country} onChange={(e) => set({ country: e.target.value })} />
                </Field>
                <Field label="Your usual fee (EUR)" hint="For one TikTok or Reel plus two stories.">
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
                <Field label="Followers">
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
                <Field label="Engagement (%)" hint="Share of followers who react to a typical post.">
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
                <legend className="font-semibold">Most of your fans are aged</legend>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    aria-label="Youngest age"
                    className={`${input} mt-0 w-20`}
                    type="number"
                    min={13}
                    max={99}
                    value={profile.audienceAge[0] || ""}
                    onChange={(e) => set({ audienceAge: [Number(e.target.value) || 0, profile.audienceAge[1]] })}
                  />
                  to
                  <input
                    aria-label="Oldest age"
                    className={`${input} mt-0 w-20`}
                    type="number"
                    min={13}
                    max={99}
                    value={profile.audienceAge[1] || ""}
                    onChange={(e) => set({ audienceAge: [profile.audienceAge[0], Number(e.target.value) || 0] })}
                  />
                </div>
              </fieldset>

              <Pills legend="Where you post" all={PLATFORMS} on={profile.platforms} label={(p) => PLATFORM_LABEL[p]} onChange={(platforms) => set({ platforms })} />
              <Pills legend="What your content is about" all={INTERESTS} on={profile.tags} onChange={(tags) => set({ tags })} />
              <Pills legend="What your fans are into" all={INTERESTS} on={profile.audienceInterests} onChange={(audienceInterests) => set({ audienceInterests })} />
              <Pills legend="Your style" all={VIBES} on={profile.vibe} onChange={(vibe) => set({ vibe })} />

              <Field label="About you" hint="One or two sentences brands will read.">
                <textarea className={`${input} resize-none`} rows={3} required maxLength={300} value={profile.bio} onChange={(e) => set({ bio: e.target.value })} />
              </Field>

              {error && (
                <p role="alert" className="font-semibold text-alert">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button className={`${button.primary} max-md:w-full`} disabled={saving}>
                  {saving ? "Saving…" : wasListed ? "Save profile" : "Save and get cast"}
                </button>
                {saved && (
                  <p role="status" className="font-semibold text-key-deep">
                    Saved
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
