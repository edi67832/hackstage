"use client";

// Log in and sign up share one screen: the form on the left, the cast on their backdrop on the right.
// Businesses sign up with a username and password. Creators also get verified, in three short steps:
// their account, their act, and proof. Nothing is sent until the last one.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { VIBE_LABEL } from "@/lib/i18n";
import { usePhrases, type Phrase } from "@/lib/phrases";
import { HOME, getJson, useSession } from "@/lib/session";
import { DEV_PROFILE, post, useStore } from "@/lib/store";
import type { Role, SessionUser, VerificationRequest, VerifiedArtistProfile } from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";
import { GroupShot } from "./GroupShot";
import { LanguageSelect } from "./LanguageSelect";
import { CheckIcon, Wordmark, button, chip, textLink } from "./ui";

const CAST = ["daria-popescu", "ilinca-dobre", "bianca-neagu"];
const LAST_STEP = 3;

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

const ROLES: { id: Role; title: string; text: Phrase }[] = [
  {
    id: "creator",
    title: "Creator",
    text: "Get paid offers that suit you, and pitch for opening slots.",
  },
  {
    id: "business",
    title: "Business",
    text: "Describe a launch and cast creators who fit it.",
  },
];

export function AuthForm({ mode, devLogin = false }: { mode: "login" | "signup"; /** Offers a login without a password, on a dev server with the local database. */ devLogin?: boolean }) {
  const { lang, tr, say } = usePhrases();
  const router = useRouter();
  const params = useSearchParams();
  const { setUser, refresh } = useSession();
  const store = useStore();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const asked = params.get("role");
  const [role, setRole] = useState<Role | null>(mode === "signup" ? (asked === "business" ? "business" : "creator") : null);
  const [step, setStep] = useState(1);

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
    if (showArtistVerify && step < LAST_STEP) {
      setStep(step + 1);
      scrollTo({ top: 0 });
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
    await enter(mode, { username, password, role });
  }

  async function enter(route: "login" | "signup" | "dev-login", body: object) {
    setError("");
    setBusy(true);
    try {
      const { user } = await post<{ user: SessionUser }>(`/api/auth/${route}`, body);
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

  const steps = [tr("Your account"), tr("Your act"), tr("Your proof")];
  const label = "block font-semibold";
  const optional = <span className="font-normal text-soft"> {tr("(optional)")}</span>;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-5 pb-12 md:px-10 lg:px-14">
        <div className="flex h-16 items-center justify-between gap-4">
          <Wordmark />
          <LanguageSelect />
        </div>

        <main className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col pt-8 md:pt-14">
          {submittedRequest ? (
            <Submitted request={submittedRequest} onAgain={() => setSubmittedRequest(null)} />
          ) : (
            <>
              <h1 className="display t1">{signup ? tr("Join the casting") : tr("Welcome back")}</h1>

              <form onSubmit={submit} className="mt-8">
                {signup && step === 1 && (
                  <fieldset className="mb-7">
                    <legend className="font-semibold">{tr("Who are you?")}</legend>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      {ROLES.map((r) => (
                        <label
                          key={r.id}
                          className="relative flex cursor-pointer flex-col rounded-lg border-[1.5px] border-ink/35 p-4 hover:border-ink has-checked:border-ink has-checked:bg-stage has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
                        >
                          <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="sr-only" />
                          <span className="display t3">{say(r.title)}</span>
                          <span className="mt-1.5 leading-snug">{tr(r.text)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                {showArtistVerify && (
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                    <ol className="flex gap-5" aria-label={tr("Sign-up steps")}>
                      {steps.map((name, i) => (
                        <li key={name} aria-current={step === i + 1 ? "step" : undefined} className={`flex items-center gap-2 font-semibold ${step === i + 1 ? "" : "text-soft"}`}>
                          <span className={`flex size-6 items-center justify-center rounded-full text-sm tabular-nums ${step === i + 1 ? "bg-ink text-white" : step > i + 1 ? "bg-key text-ink" : "ring-[1.5px] ring-current"}`}>
                            {step > i + 1 ? <CheckIcon className="size-3.5" /> : i + 1}
                          </span>
                          <span className={step === i + 1 ? "" : "max-sm:sr-only"}>{name}</span>
                        </li>
                      ))}
                    </ol>
                    <button type="button" onClick={fillExampleArtist} className={`${textLink} min-h-11`}>
                      {tr("Fill in an example")}
                    </button>
                  </div>
                )}

                <div className="space-y-5">
                  {step === 1 && (
                    <>
                      <label className={label}>
                        {tr("Username")}
                        <input
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck={false}
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="field mt-1.5"
                          aria-describedby={signup ? "username-help" : undefined}
                        />
                        {signup && (
                          <span id="username-help" className="mt-1 block font-normal text-soft">
                            {tr("3 to 30 letters, numbers, dots or dashes.")}
                          </span>
                        )}
                      </label>
                      <label className={label}>
                        {tr("Password")}
                        <input
                          type="password"
                          autoComplete={signup ? "new-password" : "current-password"}
                          required
                          minLength={signup ? 6 : undefined}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="field mt-1.5"
                          aria-describedby={signup ? "password-help" : undefined}
                        />
                        {signup && (
                          <span id="password-help" className="mt-1 block font-normal text-soft">
                            {tr("At least 6 characters.")}
                          </span>
                        )}
                      </label>
                      {showArtistVerify && (
                        <label className={label}>
                          {tr("Email")}
                          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="creator@example.com" className="field mt-1.5" />
                          <span className="mt-1 block font-normal text-soft">{tr("So our team can reach you.")}</span>
                        </label>
                      )}
                    </>
                  )}

                  {showArtistVerify && step === 2 && (
                    <>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className={label}>
                          {tr("Creator or team name")}
                          <input required autoFocus value={artistName} onChange={(e) => setArtistName(e.target.value)} placeholder={tr("e.g. Selly & Global Records")} className="field mt-1.5" />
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
                    </>
                  )}

                  {showArtistVerify && step === 3 && (
                    <>
                      <label className={label}>
                        {tr("Spotify or streaming profile URL")}
                        <input required autoFocus value={spotifyUrl} onChange={(e) => setSpotifyUrl(e.target.value)} placeholder="https://open.spotify.com/artist/..." className="field mt-1.5" />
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
                    </>
                  )}
                </div>

                {error && (
                  <p role="alert" className="mt-5 font-semibold text-alert">
                    {say(error)}
                  </p>
                )}

                <div className="mt-7 flex gap-3">
                  {showArtistVerify && step > 1 && (
                    <button type="button" className={button.quiet} onClick={() => setStep(step - 1)} disabled={busy}>
                      {tr("Back")}
                    </button>
                  )}
                  <button className={`${button.primary} flex-1`} disabled={busy}>
                    {busy
                      ? signup
                        ? showArtistVerify
                          ? tr("Checking…")
                          : tr("Creating account…")
                        : tr("Logging in…")
                      : signup
                        ? showArtistVerify
                          ? step < LAST_STEP
                            ? tr("Continue")
                            : tr("Send for verification")
                          : tr("Create business account")
                        : tr("Log in")}
                  </button>
                </div>
              </form>

              {devLogin && (
                <div className="mt-6 bg-floor p-4">
                  <button type="button" className={`${button.quiet} w-full bg-wall`} disabled={busy} onClick={() => enter("dev-login", {})}>
                    {tr("Enter as developer")}
                  </button>
                  <p className="mt-2 text-soft">{tr("No password needed. You only see this on your own computer.")}</p>
                </div>
              )}

              <p className="mt-6">
                {signup ? tr("Already have an account?") : tr("New here?")}{" "}
                <Link href={`${signup ? "/login" : "/signup"}${keepNext}`} className={`${textLink} inline-flex min-h-11 items-center`}>
                  {signup ? tr("Log in") : tr("Create an account")}
                </Link>
              </p>
            </>
          )}
        </main>
      </div>

      <aside className="sticky top-0 flex h-dvh flex-col justify-between overflow-hidden bg-stage max-lg:hidden">
        <p className="display t2 max-w-[16ch] px-12 pt-20">{tr("Brands find you because you fit, not because you're famous.")}</p>
        <GroupShot ids={CAST} className="px-6" overlap={0.3} />
      </aside>
    </div>
  );
}

/** Creators wait for a person to look at their form. Says what happened and what comes next. */
function Submitted({ request, onAgain }: { request: VerificationRequest; onAgain: () => void }) {
  const { tr, rich } = usePhrases();
  const green = request.botReport.status === "green";
  return (
    <div>
      <h1 className="display t1">{tr("You're almost in")}</h1>
      <p className="mt-5 text-lg leading-relaxed">
        {rich("Your account **{username}** opens once someone on our team approves it. Come back and log in then.", { username: request.username })}
      </p>
      <ol className="mt-8 divide-y divide-line border-y border-line">
        <li className="flex gap-4 py-5">
          <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${green ? "bg-key" : "bg-ink text-white"}`}>
            {green ? <CheckIcon className="size-4" /> : "!"}
          </span>
          <div>
            <h2 className="font-bold">{tr("Automatic check: {score} of 100", { score: request.botReport.score })}</h2>
            <p className="mt-1 text-soft">{green ? tr("Your links and details match up.") : tr("Some links or details looked thin, so a person will check them by hand.")}</p>
          </div>
        </li>
        <li className="flex gap-4 py-5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full font-bold ring-[1.5px] ring-ink">2</span>
          <div>
            <h2 className="font-bold">{tr("A person looks at your links")}</h2>
            <p className="mt-1 text-soft">{tr("They open your music, your demo and your social pages.")}</p>
          </div>
        </li>
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/login" className={button.primary}>
          {tr("Back to Log in")}
        </Link>
        <button type="button" onClick={onAgain} className={button.quiet}>
          {tr("Submit another")}
        </button>
      </div>
    </div>
  );
}
