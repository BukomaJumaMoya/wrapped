# CLAUDE.md

Guidance for Claude Code working in this repo.

## What this is
2026 Wrapped: The Kitante Edition, a one-night event app for the Rotaract Club of Kitante (Kampala). Three surfaces in one Vite + React + TypeScript SPA:
- `/present`: projector story (presenter engine in `src/present/`).
- `/`: phone voting app (`src/vote/`), opened from a QR code.
- `/hall`, `/card/:id`, `/render/:id/:format`: downloadable award cards (`src/cards/`).
- `/admin`: presenter sign-in, Winners & nominees (`src/admin/ResultsEditor.tsx`, saved to `award_results`, overrides `results.json` at runtime), People & photos (`src/admin/PhotoManager.tsx`), moderation. `/results`: all poll results.
Backend is Supabase (Postgres RPCs + Realtime), hosting is Cloudflare Pages. With no Supabase env vars the app uses `src/lib/backend/demo.ts` (localStorage + BroadcastChannel across tabs).

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- `npm run typecheck`, the only check CI runs besides the build. Keep it clean.
- `npm run show:plan`: prints the run of show with timings. The show must stay within 30–40 minutes.
- `npm run nominations:import -- <csv>`: Google Form CSV → `src/content/results.json`.
- `npm run cards:render` (needs `npm run preview` running and `npx playwright install chromium`); `CHROMIUM_PATH` overrides the browser.
- `npm run live:pull`: live-vote winners from Supabase → `results.json`.

## Where things live
- Content is data, not code: `src/content/awards.ts` (41 awards; `formTitle` must match the form column exactly), `event.ts`, `results.json` (generated), `aliases.json`.
- `PhotosProvider` (`src/content/photos.tsx`) loads saved winners and photos before rendering, calls `applyOverrides` + `rebuildShow`, and remounts the app on a full refresh. `SHOW` is a live `let` binding.
- `src/content/show.ts` builds the scene list from content. Scene kinds map 1:1 to components in `src/present/scenes.tsx`. A scene's `steps` is the number of extra clicks; `poll` opens a phone vote while `openFrom <= step < openUntil`.
- `src/lib/backend/types.ts` is the contract both backends implement. Change it in both `demo.ts` and `supabase.ts`.
- Supabase schema: `supabase/migrations/`; `supabase/setup.sql` is all migrations concatenated for one-paste setup (regenerate it when you add a migration). Phones write only through `cast_vote` / `submit_text`; presenter actions go through `set_live`, `hide_submission`, `reset_all` and require `is_admin()`. Add a new migration file rather than editing the applied one once it’s deployed.
- Photos: `src/content/photos.tsx` (`PhotosProvider`, `usePhotos().photoFor(name)`). Uploaded photos (Supabase `people` table + `photos` bucket) win over files in `src/assets/photos/`; matching is by `slugify(name)`.
- `npm run build:preview` (mode `preview-present`, `VITE_ENTRY=present`) builds a presenter-only, offline, relative-path bundle into `dist-preview/`.
- Visual system: palettes in `src/lib/palette.ts`; the background shader in `src/lib/ripple.ts` (four fields: ripple, bands, glow, flow); kinetic headlines in `src/components/Kinetic.tsx` (use `|` for line breaks).

## Conventions
- Motion: Framer Motion, ease `[0.16, 1, 0.3, 1]`. Respect `prefers-reduced-motion` (CSS kills animations; shader time freezes; confetti is skipped).
- Text from phones/DB is always rendered as text (React escapes it); never `dangerouslySetInnerHTML`.
- Cards are drawn at real pixel size (1080 wide) and exported at 2x. Card art comes from one shared WebGL context (`renderArt`), cached per award.
- Copy is in UK English, typographic quotes (’ “ ”), sentence case. The look borrows the Wrapped feel but uses no Spotify logo, fonts or wording.

## Open decisions (ask the owner)
- Which awards stay `headline` vs `reveal` vs `rapid`, and which become `live` votes (ties from the form are good candidates).
- Real stats in `event.ts` and signatory names on cards.
