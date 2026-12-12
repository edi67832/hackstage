# CREATORMATCH

**Stop choosing creators by followers. Start choosing them by fit.**

CREATORMATCH helps brands find the right content creators without hours of searching through social media. A brand describes its launch in plain words, and the app matches it with creators by audience, content, style and budget, then turns the picks into a campaign. Creators get offers that suit them, and a real say in the answer.

## How it works

| Screen | Address | What happens |
|---|---|---|
| Brief | `/` | The brand writes about its launch, then checks and corrects what the app understood. |
| Casting | `/casting` | Creators are ranked by fit. Switch to "Most followers" to see how different that list looks. |
| Campaign | `/campaign` | The picked creators together, with ideas, dates, replies and the budget. |
| Creator's offer | `/offer/<creator id>` | What the creator sees: the fee, whether it matches their usual rate, and ideas in their style. They can accept, suggest a change or decline. |

The 20 creators are fictional, and so are their numbers.

## Run it

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
git clone https://github.com/edi67832/hackstage.git
cd hackstage
npm install
npm run dev
```

Open http://localhost:3000 and click **Fill in an example** for a ready-made brief.

To see the phone layout, open http://localhost:3000/preview. It shows any page inside phone frames.

### Turn on the AI (optional)

Without a key, the app uses built-in texts, so a demo never depends on wifi. For AI writing, copy the example file and add an Anthropic API key to it:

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
| Creators and their numbers | `src/data/creators.ts` |
| How creators are drawn, and backdrop colours | `src/data/looks.ts` |
| Screens | `src/app/` |
| Shared pieces (cards, portraits, navigation) | `src/components/` |
| Matching and score weights | `src/lib/scoring.ts` |
| AI prompts | `src/lib/ai.ts` |
| Built-in texts used without AI | `src/lib/templates.ts` |

Built with React, Next.js 16, TypeScript and Tailwind CSS 4. There is no login or database: the current brief lives in the browser tab.

## Branches

- `main`: the current app, with the casting studio design.
- `old`: the first design, a festival poster look, kept for reference.

Working on the code? Read [CONTRIBUTING.md](CONTRIBUTING.md) first.
