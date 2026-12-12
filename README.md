# CREATORMATCH

**Stop choosing creators by followers. Start choosing them by fit.**

CREATORMATCH helps brands find the right content creators without hours of searching through social media. A brand describes its launch in plain words, and the app matches it with creators by audience, content, style and budget, then turns the picks into a campaign. Creators get offers that suit them, and a real say in the answer.

## How it works

The home page (`/`) is open to everyone. The rest needs an account (`/login`, or `/signup` to make one), which is either a **business** or a **creator**. Both land on their **Dashboard** (`/dashboard`).

**Home page**

A line-up of creators you can play with: pick a launch, then switch between "size by followers" and "size by fit" and watch who grows. Below it, the same idea as an offer you can answer and the next concerts.

**With any account**

| Screen | Address | What happens |
|---|---|---|
| Events | `/events` | Concert posters. Open one to see who plays, buy a demo ticket and vote for the opening act. |
| Creators | `/creators` | The cast with their ratings, reviews and stage setup. |

Tickets, artist verification, pitches to scouts, briefs, accounts, campaigns, offers and posts are all stored in Supabase.

**Dashboards**

Pick a month (or all six) at the top, or click a month in any chart. Every number on the page follows that choice, and each tile compares a month with the one before.

| | Business | Creator |
|---|---|---|
| Money | Spent, counted when a creator's post goes live. Money promised to creators who accepted but haven't posted shows underneath. | Earned, counted when your post goes live. |
| Views | From paid posts, as entered by the creators. | From your paid posts. |
| Also | Revenue (entered per campaign on its Sent page, counted in the month it was sent) and the creators you worked with, listed with offers, posts, pay and views. | Offers received, and the businesses you partnered with (posted for), listed with offers, posts, pay and views. |

How the numbers get in: after accepting, a creator opens the offer and clicks **Mark as posted** with the link and view count (and can update the views later). The business enters **revenue** on a sent campaign's page. The dashboard reminds each side when something is missing.

**Business side**

| Screen | Address | What happens |
|---|---|---|
| Brief | `/studio/brief` | The brand writes about its launch, then checks and corrects what the app understood. |
| Casting | `/casting` | Listed creators are ranked by fit. Switch to "Most followers" to see how different that list looks. |
| Campaign | `/campaign` | The draft: the picked creators together, with ideas, dates and the budget. **Send offers** sends each creator their offer. |
| Sent | `/campaigns`, `/campaigns/<id>` | Every sent campaign and each creator's answer. The Sent tab shows a red count when new answers come in. |

**Creator side**

| Screen | Address | What happens |
|---|---|---|
| Offers | `/inbox` | Every offer sent to this creator. The Offers tab (and the browser tab title) shows a red count for unread offers. |
| One offer | `/inbox/<id>` | The fee, whether it matches their usual rate, and ideas in their style. They can accept, suggest a change or decline, and change their answer later. |
| Profile | `/profile` | What businesses match against. New creators fill it in once before they show up in casting. Creators also put together their own character here; the parts and colours are in `src/data/looks.ts`. |
| Get verified | `/verify` | A short form about their sound and following. It's a demo: nothing is checked. It unlocks the Studio. |
| Studio | `/studio`, `/studio/requests` | Open slots at concerts, with the scout's contact. Creators send a pitch and follow it under Requests. |

**Language**

The EN/RO switch covers the menu, the brief, casting, campaigns and offers. Events, artists, the studio, dashboards, profile and login are still English only. The texts are in `src/lib/i18n.ts`.

The 20 seeded creators are fictional, and so are their numbers.

### Test accounts

The first time the app runs it fills an empty database with these accounts:

| Account | Username | Password |
|---|---|---|
| Business | `demo.business` | `business123` |
| Two more demo businesses | `vela.drinks`, `urban.thread` | `business123` |
| Each of the 20 creators | first name and last name with a dot, no accents: `robert.ilie`, `daria.popescu`, `rares.costache`, `teodora.lazar`… | `creator123` |

It also adds six months of fictional history (campaigns, posts, views and revenue, marked `demo`), so the dashboards have past months to show. It's made in `src/lib/server/history.ts`, and the numbers behind the dashboards are worked out in `src/lib/server/stats.ts`.

To test both sides at once, use a normal window for the business and a private window for a creator. To start over, stop the server, delete `data/local-db.json` and start it again.

### Where the data lives

**On your own computer** you need nothing: without Supabase keys, `npm run dev` keeps everything in `data/local-db.json` (git-ignored, see `src/lib/server/local-db.ts`). The login page then also has an **Enter as developer** button that needs no password. Both are off in production and as soon as keys are set.

**Online**, all accounts, sessions, creator profiles, briefs, sent campaigns, offers, posts, revenue, event tickets, artist verifications and scout interview pitches are stored in **Supabase (PostgreSQL)**.

1. Copy `.env.example` to `.env.local` (git-ignored) and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
2. Run [`supabase/schema.sql`](supabase/schema.sql) once in your Supabase SQL Editor to create the tables.
3. On first request, `src/lib/server/repo.ts` automatically seeds the 20 demo creators, 3 demo businesses, and 6 months of demo history if the database is empty.

Everything that touches storage is in `src/lib/server/repo.ts`, using the server-only admin client in `src/lib/server/supabase.ts`. Passwords are hashed with scrypt, and sessions are random tokens in an httpOnly cookie.

## Run it

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/edi67832/hackstage.git
cd hackstage
npm install
npm run dev
```

Open http://localhost:3000 and click **Enter as developer** on the login page, or log in with a test account. As a business, go to **Campaigns** and click **Fill in an example** for a ready-made brief.

To see the phone layout, open http://localhost:3000/preview. It shows any page inside phone frames.

### Turn on the AI (optional)

Without a key, the app uses built-in texts, so a demo never depends on wifi. For AI writing, copy the example file and add an `OPENAI_API_KEY` (uses `gpt-4o-mini`) or `ANTHROPIC_API_KEY` to it:

```bash
cp .env.example .env.local
```

Never commit `.env.local`.

## How the fit score is made

Each creator gets a score out of 100. Plain code works it out, so the same brief always gives the same ranking.

| Part | Weight | Question |
|---|---|---|
| Audience | 30% | Are their fans the age and crowd you want? |
| Content | 25% | Do they already post about your world? |
| Reactions | 20% | Do followers actually respond? |
| Budget | 15% | Can you pay them their usual fee? |
| Style | 10% | Do they feel like your brand? |

AI reads the brief and writes the words. It never changes a score.

## Where things are

| To change | Go to |
|---|---|
| Colours and type | `src/app/globals.css` |
| The home page, and the launches it shows | `src/components/Landing.tsx`, `src/data/launches.ts` |
| The line-up where size means fit | `src/components/Lineup.tsx` |
| Buttons, page titles and other small pieces | `src/components/ui.tsx` |
| Creators and their numbers | `src/data/creators.ts` |
| How creators are drawn, and backdrop colours | `src/data/looks.ts` |
| Screens | `src/app/` |
| Shared pieces (cards, portraits, navigation) | `src/components/` |
| Matching and score weights | `src/lib/scoring.ts` |
| AI prompts | `src/lib/ai.ts` |
| Built-in texts used without AI | `src/lib/templates.ts` |
| Accounts, sessions, campaigns and offers (storage) | `src/lib/server/repo.ts` |
| Login checks for API routes | `src/lib/server/auth.ts` |

Built with React, Next.js 16, TypeScript and Tailwind CSS 4. The business's draft brief lives in the browser tab until its offers are sent.

## Design rules

- **Size means fit.** People stand bigger, and their names get wider, the better they match. Never make someone big for another reason.
- **Green means yes.** It marks a good fit, a pick or an accepted offer, and nothing else. Buttons are ink.
- **Marigold is the stage.** Use it for the one area that needs attention on a screen.
- Lists are rows with lines between them, not cards inside cards.

## Branches

- `main`: the current app, with the casting studio design.
- `old`: the first design, a festival poster look, kept for reference.

Working on the code? Read [CONTRIBUTING.md](CONTRIBUTING.md) first.
