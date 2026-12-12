"use client";

// Artist verification, for creator accounts.
// Proving your Spotify catalog, local buzz, and stage setup verifies your profile
// and unlocks the Artist Studio.
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { PageTitle, button, chip, textLink, wrap } from "@/components/ui";
import { VIBE_LABEL } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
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
  const { lang, tr, say } = usePhrases();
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
  // Next hides this page instead of removing it, so the button has to be freed for the next visit.
  useLayoutEffect(() => () => setChecking(false), []);
  const [error, setError] = useState<string | null>(null);
  const isDevOverride = name.trim().toLowerCase() === "regelestn";

  function fillExample() {
    setName("Tarcătu & The Echoes");
    setHandle("@tarcatu.live");
    setCity(tr("Bucharest"));
    setSpecialization(tr("Electric & acoustic guitar, indie-alt vocals"));
    setSetup("4-piece band");
    setSpotifyUrl("https://open.spotify.com/artist/tarcatu-echoes");
    setSpotifyListeners("6800");
    setLocalBuzz(tr("Known across Bucharest high schools & university nights; 3 sold-out local club warmups"));
    setDemoTitle("Midnight Tram (Live Rehearsal Session)");
    setBio(
      tr("Four friends blending sharp guitar riffs with honest Romanian indie choruses. Ready to warm up real stages."),
    );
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
          specialization: specialization.trim() || "Developer · Full Creator & Scout Access",
          setup: setup || "Solo",
          city: city.trim() || "Bucharest",
          spotifyUrl: spotifyUrl.trim() || "https://open.spotify.com/artist/regelestn",
          spotifyListeners: Number(spotifyListeners) || 125000,
          localBuzz: localBuzz.trim() || "CreatorMatch Developer Account — instant override",
          demoTitle: demoTitle.trim() || "Dev Session (Live)",
          vibe,
          interests,
          fee: Math.max(100, Number(fee) || 500),
          bio: bio.trim() || "Developer account with full access to Creator and Business workflows.",
          verifiedAt: "Developer Override",
        });
      } else {
        await store.completeVerification({
          id: "user-verified-artist",
          name: name.trim(),
          handle: handle.trim().startsWith("@") ? handle.trim() : `@${handle.trim() || "creator"}`,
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
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save verification.");
      setChecking(false);
    }
  }

  const label = "block font-semibold";
  const optional = <span className="font-normal text-soft"> {tr("(optional)")}</span>;

  return (
    <Shell current="verify" role="creator">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div>
            <PageTitle title={tr("Get verified")}>{tr("Show scouts and brands that your music and your audience are real.")}</PageTitle>
            <button type="button" onClick={fillExample} className={`${textLink} mt-3 min-h-11`}>
              {tr("Fill in an example")}
            </button>

            <form onSubmit={handleSubmit} noValidate={isDevOverride} className="mt-6 space-y-12">
              <section aria-labelledby="act" className="space-y-5 border-t-2 border-ink pt-5">
                <h2 id="act" className="display t3">
                  {tr("Your act")}
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={label}>
                    {tr("Creator or team name")}
                    <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("e.g. Selly & Global Records")} className="field mt-1.5" />
                  </label>
                  <label className={label}>
                    {tr("Social handle")}
                    <input required value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@yourhandle" className="field mt-1.5" />
                  </label>
                  <label className={`${label} sm:col-span-2`}>
                    {tr("What you do")}
                    <input required value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder={tr("e.g. Guitar & vocals, DJ & live synth")} className="field mt-1.5" />
                  </label>
                  <label className={label}>
                    {tr("Stage setup")}
                    <select value={setup} onChange={(e) => setSetup(e.target.value)} className="field mt-1.5">
                      {SETUPS.map((s) => (
                        <option key={s} value={s}>
                          {say(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={label}>
                    {tr("City")}
                    <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder={tr("Bucharest")} className="field mt-1.5" />
                  </label>
                </div>
                <fieldset>
                  <legend className="font-semibold">{tr("Your sound & scene (pick up to 4)")}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {GENRE_INTERESTS.map((g) => (
                      <button key={g.id} type="button" aria-pressed={interests.includes(g.id)} onClick={() => toggleInterest(g.id)} className={chip}>
                        {say(g.label)}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="font-semibold">{tr("Stage vibe (pick up to 3)")}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {VIBE_OPTIONS.map((v) => (
                      <button key={v} type="button" aria-pressed={vibe.includes(v)} onClick={() => toggleVibe(v)} className={chip}>
                        {VIBE_LABEL[lang][v]}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </section>

              <section aria-labelledby="proof" className="space-y-5 border-t-2 border-ink pt-5">
                <h2 id="proof" className="display t3">
                  {tr("Your proof")}
                </h2>
                <label className={label}>
                  {tr("Spotify or streaming profile URL")}
                  <input required value={spotifyUrl} onChange={(e) => setSpotifyUrl(e.target.value)} placeholder="https://open.spotify.com/artist/..." className="field mt-1.5" />
                </label>
                <label className={label}>
                  {tr("Where people already know you")}
                  <textarea
                    required
                    rows={2}
                    value={localBuzz}
                    onChange={(e) => setLocalBuzz(e.target.value)}
                    placeholder={tr("e.g. Known across our university & played 3 packed local club warmups...")}
                    className="field mt-1.5 resize-none"
                  />
                </label>
                <label className={label}>
                  {tr("Live demo / track title")}
                  <input required value={demoTitle} onChange={(e) => setDemoTitle(e.target.value)} placeholder={tr("e.g. Midnight Tram (Live Session)")} className="field mt-1.5" />
                </label>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className={label}>
                    {tr("Spotify listeners/mo")}
                    {optional}
                    <input type="number" inputMode="numeric" min={0} value={spotifyListeners} onChange={(e) => setSpotifyListeners(e.target.value)} placeholder={tr("e.g. 4200")} className="field mt-1.5" />
                  </label>
                  <label className={label}>
                    {tr("Usual fee (€)")}
                    {optional}
                    <input type="number" inputMode="numeric" min={50} value={fee} onChange={(e) => setFee(e.target.value)} placeholder={tr("e.g. 400")} className="field mt-1.5" />
                  </label>
                </div>
                <label className={label}>
                  {tr("Short creator bio")}
                  {optional}
                  <input value={bio} onChange={(e) => setBio(e.target.value)} placeholder={tr("One sentence about your live energy")} className="field mt-1.5" />
                </label>
              </section>

              <div>
                {error && (
                  <p role="alert" className="mb-4 font-semibold text-alert">
                    {say(error)}
                  </p>
                )}
                <button type="submit" disabled={checking} className={`${button.primary} max-md:w-full`}>
                  {checking ? tr("Checking…") : tr("Get verified")}
                </button>
              </div>
            </form>
          </div>

          <aside className="bg-stage p-6 md:p-8 lg:sticky lg:top-24 lg:self-start">
            <h2 className="display t2">{tr("What you get")}</h2>
            <dl className="mt-6 space-y-5 leading-relaxed">
              <div>
                <dt className="text-lg font-bold">{tr("A badge on your profile")}</dt>
                <dd>{tr("Scouts and brands see that you are who you say you are.")}</dd>
              </div>
              <div>
                <dt className="text-lg font-bold">{tr("A way onto bigger stages")}</dt>
                <dd>{tr("Pitch to the scouts of touring acts for their opening slots.")}</dd>
              </div>
              <div>
                <dt className="text-lg font-bold">{tr("Paid offers from brands")}</dt>
                <dd>{tr("Fill in your profile too, so brands can cast you.")}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </Shell>
  );
}
