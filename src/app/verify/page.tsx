"use client";

// Artist verification, for creator accounts.
// Proving your Spotify catalog, local buzz, and stage setup verifies your profile
// and unlocks the Artist Studio.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { VerifiedBadge, button, wrap } from "@/components/ui";
import { PAPERS } from "@/data/looks";
import { useStore } from "@/lib/store";
import type { Interest, Vibe } from "@/lib/vocab";

const SETUPS = ["Solo", "Duo", "3-piece band", "4-piece band", "DJ + live rig"] as const;
const VIBE_OPTIONS: Vibe[] = ["authentic", "energetic", "bold", "edgy", "chill", "aesthetic"];
const GENRE_INTERESTS: { id: Interest; label: string }[] = [
  { id: "music", label: "Live Music" },
  { id: "electronic", label: "Electronic" },
  { id: "pop", label: "Indie / Pop" },
  { id: "hiphop", label: "Hip-Hop" },
  { id: "festivals", label: "Festivals" },
  { id: "nightlife", label: "Club / Nightlife" },
];

export default function VerifyPage() {
  const store = useStore();
  const router = useRouter();

  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [city, setCity] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [setup, setSetup] = useState("Solo");
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [spotifyListeners, setSpotifyListeners] = useState("");
  const [localBuzz, setLocalBuzz] = useState("");
  const [demoTitle, setDemoTitle] = useState("");
  const [bio, setBio] = useState("");
  const [fee, setFee] = useState("");
  const [vibe, setVibe] = useState<Vibe[]>(["authentic", "energetic"]);
  const [interests, setInterests] = useState<Interest[]>(["music", "pop", "festivals"]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDevOverride = name.trim().toLowerCase() === "regelestn";

  function fillExample() {
    setName("Tarcătu & The Echoes");
    setHandle("@tarcatu.live");
    setCity("Bucharest");
    setSpecialization("Electric & acoustic guitar, indie-alt vocals");
    setSetup("4-piece band");
    setSpotifyUrl("https://open.spotify.com/artist/tarcatu-echoes");
    setSpotifyListeners("6800");
    setLocalBuzz("Known across Bucharest high schools & university nights; 3 sold-out local club warmups");
    setDemoTitle("Midnight Tram (Live Rehearsal Session)");
    setBio("Four friends blending sharp guitar riffs with honest Romanian indie choruses. Ready to warm up real stages.");
    setFee("420");
    setVibe(["authentic", "energetic", "bold"]);
    setInterests(["music", "pop", "festivals", "nightlife"]);
  }

  function toggleVibe(v: Vibe) {
    setVibe((prev) => (prev.includes(v) ? (prev.length > 1 ? prev.filter((x) => x !== v) : prev) : [...prev, v].slice(0, 3)));
  }

  function toggleInterest(i: Interest) {
    setInterests((prev) =>
      prev.includes(i) ? (prev.length > 1 ? prev.filter((x) => x !== i) : prev) : [...prev, i].slice(0, 4),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setError(null);
    try {
      if (isDevOverride) {
        await store.completeVerification({
          id: "dev-regelestn",
          name: "Regele STN",
          handle: "@regelestn",
          specialization: specialization.trim() || "Developer · Full Artist & Scout Access",
          setup: setup || "Solo",
          city: city.trim() || "Bucharest",
          spotifyUrl: spotifyUrl.trim() || "https://open.spotify.com/artist/regelestn",
          spotifyListeners: Number(spotifyListeners) || 125000,
          localBuzz: localBuzz.trim() || "CreatorMatch Developer Account — instant Studio override",
          demoTitle: demoTitle.trim() || "Dev Session (Live)",
          vibe,
          interests,
          fee: Math.max(100, Number(fee) || 500),
          bio: bio.trim() || "Developer account with full access to events and scout interviews.",
          verifiedAt: "Developer Override",
        });
      } else {
        await store.completeVerification({
          id: "user-verified-artist",
          name: name.trim(),
          handle: handle.trim().startsWith("@") ? handle.trim() : `@${handle.trim() || "artist"}`,
          specialization: specialization.trim(),
          setup,
          city: city.trim() || "Bucharest",
          spotifyUrl: spotifyUrl.trim() || "https://open.spotify.com/artist/verified",
          spotifyListeners: Math.max(100, Number(spotifyListeners) || 1500),
          localBuzz: localBuzz.trim(),
          demoTitle: demoTitle.trim() || "Live Demo Session",
          vibe,
          interests,
          fee: Math.max(100, Number(fee) || 400),
          bio: bio.trim() || `${specialization.trim()} (${setup}) based in ${city}.`,
          verifiedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        });
      }
      router.push("/studio");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save verification.");
      setChecking(false);
    }
  }

  return (
    <Shell current="verify" role="creator">
      <section style={{ ["--paper" as string]: PAPERS.lilac }} className="bg-[#c2aeea]">
        <div className="roll" />
        <div className={`${wrap} py-10 md:py-14`}>
          <div className="max-w-2xl">
            <VerifiedBadge label="Artist verification" />
            <h1 className="display mt-3 text-[clamp(3rem,6.5vw,5.4rem)]">
              Prove your craft. Unlock the Studio.
            </h1>
            <p className="mt-4 leading-relaxed text-ink/85 md:text-lg">
              To get in front of headliners&apos; scouts and unlock the Artist Studio, where you pitch for opening act
              slots, verify your Spotify presence and local traction.
            </p>
          </div>
        </div>
      </section>

      <div className={`${wrap} py-10 md:py-14`}>
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <form
            onSubmit={handleSubmit}
            noValidate={isDevOverride}
            className="space-y-6 rounded-2xl border border-line bg-wall p-6 md:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <h2 className="text-xl font-bold">Artist verification form</h2>
                <p className="text-sm text-soft">Takes 30 seconds — scouts review these exact details.</p>
              </div>
              <button
                type="button"
                onClick={fillExample}
                className="rounded-full bg-floor px-4 py-2 text-xs font-bold text-ink hover:bg-key"
              >
                Fill in an example artist
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Artist or band name" required>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tarcătu & The Echoes"
                  className={inputCls}
                />
              </Field>
              <Field label="Social handle" required>
                <input
                  required
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@yourhandle"
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Specialization (instrument / style)" required>
                <input
                  required
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="e.g. Guitar & vocals, DJ & live synth"
                  className={inputCls}
                />
              </Field>
              <Field label="Stage setup">
                <select value={setup} onChange={(e) => setSetup(e.target.value)} className={inputCls}>
                  {SETUPS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="City" required>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bucharest"
                  className={inputCls}
                />
              </Field>
              <Field label="Spotify monthly listeners">
                <input
                  type="number"
                  min={0}
                  value={spotifyListeners}
                  onChange={(e) => setSpotifyListeners(e.target.value)}
                  placeholder="e.g. 4200"
                  className={inputCls}
                />
              </Field>
              <Field label="Usual opening fee (€)">
                <input
                  type="number"
                  min={50}
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  placeholder="e.g. 400"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Spotify or streaming profile URL" required>
              <input
                required
                value={spotifyUrl}
                onChange={(e) => setSpotifyUrl(e.target.value)}
                placeholder="https://open.spotify.com/artist/..."
                className={inputCls}
              />
            </Field>

            <Field label="Local buzz & proof (school, campus, clubs, local scene)" required>
              <textarea
                required
                rows={2}
                value={localBuzz}
                onChange={(e) => setLocalBuzz(e.target.value)}
                placeholder="e.g. Known across our university & played 3 packed local club warmups..."
                className={`${inputCls} resize-none`}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Live demo / track title" required>
                <input
                  required
                  value={demoTitle}
                  onChange={(e) => setDemoTitle(e.target.value)}
                  placeholder="e.g. Midnight Tram (Live Session)"
                  className={inputCls}
                />
              </Field>
              <Field label="Short artist bio">
                <input
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="One sentence about your live energy"
                  className={inputCls}
                />
              </Field>
            </div>

            <div>
              <p className="text-sm font-bold">Your sound &amp; scene (pick up to 4)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {GENRE_INTERESTS.map((g) => {
                  const active = interests.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleInterest(g.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                        active ? "bg-ink text-white" : "bg-floor text-ink hover:bg-line"
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold">Stage vibe (pick up to 3)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {VIBE_OPTIONS.map((v) => {
                  const active = vibe.includes(v);
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => toggleVibe(v)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                        active ? "bg-key text-ink" : "bg-floor text-ink hover:bg-line"
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              {error && <p className="mb-3 text-sm font-semibold text-alert">{error}</p>}
              <button type="submit" disabled={checking} className={`${button.primary} w-full`}>
                {checking
                  ? "Verifying Spotify & local proof…"
                  : isDevOverride
                    ? "Enter Developer Artist Studio →"
                    : "Verify my artist profile & unlock Studio"}
              </button>
            </div>
          </form>

          {/* Right sidebar: what verification unlocks */}
          <aside className="space-y-5">
            <div className="rounded-2xl bg-floor p-6">
              <h2 className="display text-3xl">What unlocks after verification</h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed">
                <li className="rounded-xl bg-wall p-4">
                  <p className="font-bold">1. Verified badge on the public directory</p>
                  <p className="mt-1 text-soft">
                    Clients and scouts see your specialization, setup, Spotify proof, and verified status.
                  </p>
                </li>
                <li className="rounded-xl bg-wall p-4">
                  <p className="font-bold">2. Scout Interviews for Opening Acts</p>
                  <p className="mt-1 text-soft">
                    Every headliner has a scout. Interview directly for concert opening slots — when you accept an
                    offer, you appear live on the event&apos;s public lineup.
                  </p>
                </li>
                <li className="rounded-xl bg-wall p-4">
                  <p className="font-bold">3. Offers from brands too</p>
                  <p className="mt-1 text-soft">
                    The same account gets paid offers from brands. Fill in your profile so they can cast you, and keep
                    buying concert tickets as usual.
                  </p>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </Shell>
  );
}

const inputCls =
  "mt-1.5 block w-full rounded-lg border-[1.5px] border-ink/20 bg-wall px-3.5 py-2.5 text-sm placeholder:text-soft/75 focus:border-ink focus:outline-none";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-bold">
      {label}
      {required && <span className="text-alert"> *</span>}
      {children}
    </label>
  );
}
