# Team workflow (5 people: 2–3 code, 2 design)

## Setup (each coder, once)
```bash
git clone <repo-url>
cd hackatondec26
npm install
npm run dev
```
- App: http://localhost:3000
- **Mobile preview:** http://localhost:3000/preview shows any page in iPhone and Pixel frames.
  Or use Chrome DevTools → device toolbar (Cmd+Shift+M).

## Who owns what (avoid merge conflicts)
| Area | Folder | Owner |
|---|---|---|
| Screens / UI | `src/app/**/page.tsx`, `src/components/` | Coder A |
| API / data | `src/app/api/`, `src/lib/` | Coder B |
| Design | Figma file (link: ___) | Designers |
| Assets (icons, images) | `public/` | Designers export → anyone commits |

Agree on the API shape (endpoints and JSON) in the first 30 minutes and write it below.

## Git rules
1. `main` must always run. Never force-push to it.
2. One short branch per feature: `git switch -c feat/login`
3. Commit and push often; open a small PR and merge it within 1–2 hours.
4. Before opening a PR: `git pull origin main` and check `npm run dev` still works.
5. Say in the group chat when you start touching a shared file (`layout.tsx`, `globals.css`).

## Design → code hand-off
- Designers set up colors, fonts and base components in Figma first.
- Coders put design tokens in `src/app/globals.css` (Tailwind `@theme`) once, then use them everywhere.
- Design for a **393 × 852** phone frame (iPhone 15) first; the web layout grows from it.
- Every PR gets a Vercel preview link. Designers review the real build at `<preview-url>/preview`.

## API contract
_(fill in)_
```
GET  /api/...   →  { ... }
POST /api/...   ←  { ... }
```
