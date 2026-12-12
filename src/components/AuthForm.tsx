"use client";

// Log in and sign up share one screen: the studio backdrop with the cast, and the form in front.
// When signing up as an Artist / Creator, the full Artist Verification fields appear right inside the form.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { PAPERS } from "@/data/looks";
import { VIBE_LABEL } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { HOME, getJson, useSession } from "@/lib/session";
import { DEV_PROFILE, post, useStore } from "@/lib/store";
import type { Role, SessionUser, VerificationRequest, VerifiedArtistProfile } from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";
import { GroupShot } from "./GroupShot";
import { LanguageSelect } from "./LanguageSelect";
import { SplitHeadline, button, textLink, wrap } from "./ui";

const CAST = ["daria-popescu", "robert-ilie", "ilinca-dobre", "david-radu", "bianca-neagu"];
const input =
  "mt-1.5 block w-full rounded-md border-[1.5px] border-ink/25 bg-wall px-3.5 py-2.5 text-sm hover:border-ink focus:border-ink focus:outline-none";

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

const ROLES: { id: Role; title: string; text: string }[] = [
  {
    id: "creator",
    title: "Creator",
    text: "Get verified, collaborate with other creators through scouts, and reply to public business campaigns.",
  },
  {
    id: "business",
    title: "Business",
    text: "Publish public promotion campaigns, discover fitting creators, and message them directly.",
  },
];

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { lang, tr, rich, say } = usePhrases();
  const router = useRouter();
  const params = useSearchParams();
  const { setUser, refresh } = useSession();
  const store = useStore();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(mode === "signup" ? "creator" : null);

  // Full artist verification fields (shown inline when signing up as Artist / Creator)
  const [email, setEmail] = useState("");
  const [artistName, setArtistName] = useState("");
  const [handle, setHandle] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [setup, setSetup] = useState("Solo");
  const [city, setCity] = useState("");
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [spotifyListeners, setSpotifyListeners] = useState("");
  const [fee, setFee] = useState("");
  const [localBuzz, setLocalBuzz] = useState("");
  const [demoTitle, setDemoTitle] = useState("");
  const [bio, setBio] = useState("");
  const [vibe, setVibe] = useState<Vibe[]>(["authentic", "energetic"]);
  const [interests, setInterests] = useState<Interest[]>(["music", "pop", "festivals"]);
  const [submittedRequest, setSubmittedRequest] = useState<VerificationRequest | null>(null);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Next keeps this page alive, only hidden, after logging in. Without this, logging out would bring back
  // a button stuck on "Logging in…", with the last password still typed in.
  useLayoutEffect(
    () => () => {
      setBusy(false);
      setPassword("");
      setError("");
    },
    [],
  );

  const signup = mode === "signup";
  const showArtistVerify = signup && role === "creator";
  const wanted = params.get("next");
  const next = wanted && /^\/(?![/\\])/.test(wanted) ? wanted : null;
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : "";

  function fillExampleArtist() {
    const suffix = Math.floor(10 + Math.random() * 89);
    setUsername(`selly.global.${suffix}`);
    setPassword("artist123");
    setEmail(`selly.${suffix}@globalrecords.demo`);
    setArtistName("Selly & Global Records");
    setHandle("@selly.global");
    setCity(tr("Bucharest"));
    setSpecialization(tr("Pop & hip-hop stage production, viral music collabs"));
    setSetup("4-piece band");
    setSpotifyUrl("https://open.spotify.com/artist/selly-global-records");
    setSpotifyListeners("94000");
    setLocalBuzz(tr("Headline student festivals & major Romanian YouTube music releases"));
    setDemoTitle("Bucharest Nights (Live Studio Cut)");
    setBio(tr("High-energy live pop & rap collective bringing massive Gen-Z turnout."));
    setFee("1200");
    setVibe(["energetic", "bold", "authentic"]);
    setInterests(["music", "pop", "hiphop", "festivals"]);
    setError("");
  }

  function toggleVibe(v: Vibe) {
    setVibe((prev) => (prev.includes(v) ? (prev.length > 1 ? prev.filter((x) => x !== v) : prev) : [...prev, v].slice(0, 3)));
  }

  function toggleInterest(i: Interest) {
    setInterests((prev) =>
      prev.includes(i) ? (prev.length > 1 ? prev.filter((x) => x !== i) : prev) : [...prev, i].slice(0, 4),
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (signup && !role) {
      setError("Choose a Creator or a Business account.");
      return;
    }
    if (showArtistVerify) {
      if (
        !email.trim() ||
        !artistName.trim() ||
        !handle.trim() ||
        !specialization.trim() ||
        !city.trim() ||
        !spotifyUrl.trim() ||
        !localBuzz.trim() ||
        !demoTitle.trim()
      ) {
        setError("Please fill in all required creator verification fields (or click Fill in an example creator).");
        return;
      }
      setBusy(true);
      try {
        const { request } = await post<{ request: VerificationRequest }>("/api/verification-requests", {
          username,
          password,
          email,
          artistName,
          handle,
          specialization,
          setup,
          city,
          spotifyUrl,
          spotifyListeners: Number(spotifyListeners) || 0,
          fee: Number(fee) || 400,
          localBuzz,
          demoTitle,
          bio,
          vibe,
          interests,
        });
        setSubmittedRequest(request);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    try {
      const { user } = await post<{ user: SessionUser }>(`/api/auth/${mode}`, { username, password, role });
      store.clearAccount({ keepTickets: true });
      if (user.isDeveloper) {
        await fillMissingProfile(DEV_PROFILE);
      } else if (user.role === "creator") {
        await fillMissingProfile({
          id: user.creatorId ?? user.id,
          name: user.username,
          handle: `@${user.username}`,
          specialization: "Verified Creator",
          setup: "Solo",
          city: "Bucharest",
          spotifyUrl: `https://open.spotify.com/artist/${user.username}`,
          spotifyListeners: 4500,
          localBuzz: "Verified CreatorMatch creator account",
          demoTitle: "Live Session",
          vibe: ["authentic", "energetic"],
          interests: ["music", "pop", "festivals"],
          fee: 400,
          bio: `Verified creator account (@${user.username}).`,
          verifiedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        });
      }
      setUser(user);
      await refresh();
      if (user.isDeveloper) {
        router.replace("/dev");
      } else {
        router.replace(next ?? HOME);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  /** Gives accounts without a creator profile a starter one. A saved profile is never replaced. */
  async function fillMissingProfile(starter: VerifiedArtistProfile) {
    try {
      const { profile } = await getJson<{ profile: VerifiedArtistProfile | null }>("/api/verify");
      if (!profile) await store.completeVerification(starter);
    } catch {
      // The login itself worked, and the profile can still be filled in on /verify.
    }
  }

  return (
    <div style={{ ["--paper" as string]: PAPERS.blush }} className="relative flex min-h-dvh flex-col overflow-hidden bg-blush">
      <div className="roll" />
      <div className={`${wrap} relative z-10 grid flex-1 items-start gap-8 pt-8 pb-10 md:pt-12 lg:grid-cols-[0.95fr_1.15fr] lg:gap-12`}>
        <div className="lg:sticky lg:top-10">
          <div className="flex items-center justify-between gap-4">
            <p className="inline-flex items-center font-display text-[1.45rem] leading-none font-black tracking-[-0.04em] text-ink">
              creator<span className="ml-0.5 rounded-md bg-key px-1.5 py-0.5 text-ink">match</span>
            </p>
            <LanguageSelect className="border-ink/20 bg-wall/95 shadow-xs" />
          </div>
          <SplitHeadline
            text={signup ? tr("Join the casting") : tr("Start earning money now")}
            className="mt-8 text-[clamp(3rem,6.4vw,5.6rem)]"
          />
          <p className="mt-5 max-w-[44ch] font-medium leading-relaxed text-ink/80 md:text-lg">
            {tr("Brands find creators by fit, not by followers. Creators get verified, collaborate through scouts, and reply to public campaigns.")}
          </p>
        </div>

        {submittedRequest ? (
          <div className="rounded-2xl border border-line bg-wall p-6 shadow-xl shadow-ink/5 md:p-8">
            <span className="inline-flex rounded-full bg-key px-3 py-1 text-xs font-bold text-ink">
              {tr("Verification in progress")}
            </span>
            <h2 className="display mt-3 text-4xl">{tr("We're verifying your account")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-soft">
              {rich(
                "We sent a confirmation email to **{email}** letting you know your creator profile is under review. Your account (**@{username}**) will be created and activated as soon as our team gives the final green light.",
                { email: submittedRequest.email, username: submittedRequest.username },
              )}
            </p>

            <div className="mt-5 rounded-xl bg-floor p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">{tr("Step 1: Automated AI Pre-Check")}</p>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    submittedRequest.botReport.status === "green" ? "bg-key text-ink" : "bg-ink text-white"
                  }`}
                >
                  {submittedRequest.botReport.status === "green"
                    ? tr("AI Green Light · {score}/100", { score: submittedRequest.botReport.score })
                    : tr("Flagged for manual check · {score}/100", { score: submittedRequest.botReport.score })}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-soft">{say(submittedRequest.botReport.summary)}</p>
            </div>

            <div className="mt-4 rounded-xl border border-line p-4 text-xs text-soft">
              <p className="font-bold text-ink">{tr("Step 2: Manual review by our team")}</p>
              <p className="mt-1">
                {rich(
                  "Our reviewer received your verified Link Tree (Spotify, Instagram, TikTok, YouTube demo, local buzz). Once approved, you can log in with **{username}**.",
                  { username: submittedRequest.username },
                )}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/login" className={`${button.primary} flex-1`}>
                {tr("Back to Log in")}
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedRequest(null)}
                className={button.quiet}
              >
                {tr("Submit another")}
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={submit} className="rounded-2xl border border-ink/15 bg-wall p-6 shadow-2xl shadow-ink/15 md:p-8" noValidate>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-bold tracking-wide text-key">
              {tr("Get verified")}
            </p>
            {showArtistVerify && (
              <button
                type="button"
                onClick={fillExampleArtist}
                className="rounded-full bg-floor px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-key"
              >
                {tr("Fill in an example creator")}
              </button>
            )}
          </div>
          <h2 className="display mt-3 text-[2rem] md:text-4xl">{signup ? tr("Create your account") : tr("Log in")}</h2>

          {signup && (
            <fieldset className="mt-5">
              <legend className="text-sm font-bold">{tr("Who are you?")}</legend>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <label
                    key={r.id}
                    className="flex cursor-pointer flex-col rounded-md border-[1.5px] border-ink/25 p-3.5 hover:border-ink has-checked:border-ink has-checked:bg-key/25 has-checked:outline-2 has-checked:outline-ink"
                  >
                    <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="sr-only" />
                    <span className="font-bold">{say(r.title)}</span>
                    <span className="mt-1 text-xs leading-snug text-soft">{say(r.text)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-bold" htmlFor="username">
                {tr("Username")}{signup && <span className="text-alert"> *</span>}
              </label>
              <input
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={input}
              />
            </div>
            <div>
              <label className="block text-sm font-bold" htmlFor="password">
                {tr("Password")}{signup && <span className="text-alert"> *</span>}
              </label>
              <input
                id="password"
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
            </div>
          </div>
          {signup && (
            <p className="mt-1.5 text-xs text-soft">
              {tr("Username: 3–30 chars (letters, numbers, dots, dashes). Password: at least 6 characters.")}
            </p>
          )}

          {/* Full Artist Verification fields right inside signup */}
          {showArtistVerify && (
            <div className="mt-6 space-y-4 border-t border-line pt-5">
              <div>
                <p className="text-sm font-bold">{tr("Creator verification details")}</p>
                <p className="text-xs text-soft">{tr("Scouts and businesses review these exact details.")}</p>
              </div>

              <label className="block text-sm font-bold">
                {tr("Email (we'll notify you when verified)")} <span className="text-alert">*</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="creator@example.com"
                  className={input}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold">
                  {tr("Creator or team name")} <span className="text-alert">*</span>
                  <input
                    required
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    placeholder={tr("e.g. Selly & Global Records")}
                    className={input}
                  />
                </label>
                <label className="block text-sm font-bold">
                  {tr("Social handle")} <span className="text-alert">*</span>
                  <input
                    required
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@yourhandle"
                    className={input}
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold">
                  {tr("Specialization (instrument / style)")} <span className="text-alert">*</span>
                  <input
                    required
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder={tr("e.g. Guitar & vocals, DJ & live synth")}
                    className={input}
                  />
                </label>
                <label className="block text-sm font-bold">
                  {tr("Stage setup")}
                  <select value={setup} onChange={(e) => setSetup(e.target.value)} className={input}>
                    {SETUPS.map((s) => (
                      <option key={s} value={s}>
                        {say(s)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-sm font-bold">
                  {tr("City")} <span className="text-alert">*</span>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={tr("Bucharest")}
                    className={input}
                  />
                </label>
                <label className="block text-sm font-bold">
                  {tr("Spotify listeners/mo")}
                  <input
                    type="number"
                    min={0}
                    value={spotifyListeners}
                    onChange={(e) => setSpotifyListeners(e.target.value)}
                    placeholder={tr("e.g. 4200")}
                    className={input}
                  />
                </label>
                <label className="block text-sm font-bold">
                  {tr("Usual fee (€)")}
                  <input
                    type="number"
                    min={50}
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    placeholder={tr("e.g. 400")}
                    className={input}
                  />
                </label>
              </div>

              <label className="block text-sm font-bold">
                {tr("Spotify or streaming profile URL")} <span className="text-alert">*</span>
                <input
                  required
                  value={spotifyUrl}
                  onChange={(e) => setSpotifyUrl(e.target.value)}
                  placeholder="https://open.spotify.com/artist/..."
                  className={input}
                />
              </label>

              <label className="block text-sm font-bold">
                {tr("Local buzz & proof (school, campus, clubs, local scene)")} <span className="text-alert">*</span>
                <textarea
                  required
                  rows={2}
                  value={localBuzz}
                  onChange={(e) => setLocalBuzz(e.target.value)}
                  placeholder={tr("e.g. Known across our university & played 3 packed local club warmups...")}
                  className={`${input} resize-none`}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold">
                  {tr("Live demo / track title")} <span className="text-alert">*</span>
                  <input
                    required
                    value={demoTitle}
                    onChange={(e) => setDemoTitle(e.target.value)}
                    placeholder={tr("e.g. Midnight Tram (Live Session)")}
                    className={input}
                  />
                </label>
                <label className="block text-sm font-bold">
                  {tr("Short creator bio")}
                  <input
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={tr("One sentence about your live energy")}
                    className={input}
                  />
                </label>
              </div>

              <div>
                <p className="text-xs font-bold">{tr("Your sound & scene (pick up to 4)")}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {GENRE_INTERESTS.map((g) => {
                    const active = interests.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleInterest(g.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          active ? "bg-ink text-white" : "bg-floor text-ink hover:bg-line"
                        }`}
                      >
                        {say(g.label)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold">{tr("Stage vibe (pick up to 3)")}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {VIBE_OPTIONS.map((v) => {
                    const active = vibe.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => toggleVibe(v)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          active ? "bg-key text-ink" : "bg-floor text-ink hover:bg-line"
                        }`}
                      >
                        {VIBE_LABEL[lang][v]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 text-sm font-semibold text-alert">
              {say(error)}
            </p>
          )}

          <button className={`${button.primary} mt-6 w-full`} disabled={busy}>
            {busy
              ? signup
                ? showArtistVerify
                  ? tr("Running AI pre-check…")
                  : tr("Creating account…")
                : tr("Logging in…")
              : signup
                ? showArtistVerify
                  ? tr("Submit for creator verification")
                  : tr("Create business account")
                : tr("Log in")}
          </button>

          <p className="mt-5 text-center text-sm">
            {signup ? tr("Already have an account?") : tr("New here?")}{" "}
            <Link href={`${signup ? "/login" : "/signup"}${keepNext}`} className={textLink}>
              {signup ? tr("Log in") : tr("Create an account")}
            </Link>
          </p>
        </form>
        )}
      </div>
      <GroupShot ids={CAST} className="mx-auto w-full max-w-[900px] px-5" />
    </div>
  );
}
