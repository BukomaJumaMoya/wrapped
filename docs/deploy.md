# Deploy: Supabase + Cloudflare Pages

Phones talk to Supabase directly (Realtime + Postgres functions); Cloudflare Pages only serves the static app. Both free tiers are plenty for one club night.

## 1. Supabase (database and realtime)

1. Create a project at <https://supabase.com/dashboard>. Pick the region closest to Kampala (e.g. **eu-west** or **eu-central**).
2. **SQL Editor** → paste and run each file in `supabase/migrations/` in order (`…000000_init.sql`, then `…010000_people_photos.sql`). The second one creates the public `photos` and `cards` storage buckets.
3. Still in the SQL editor, add the presenter email(s):
   ```sql
   insert into public.admins (email) values ('your-email@example.com');
   ```
4. **Authentication → Sign In / Providers**: turn on **Allow anonymous sign-ins** (phones use it) and keep **Email** on (the presenter uses a magic link).
5. **Authentication → URL Configuration**: set **Site URL** to your Pages URL and add `https://<your-site>/admin` to the redirect URLs.
6. **Project Settings → API**: copy the **Project URL** and the **anon public** key. Copy the **service_role** key too, for scripts only (never put it in the app).

Using the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push`.

## 2. Cloudflare Pages (hosting)

**From GitHub (recommended):** Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick this repo.

- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables (Production):
  - `VITE_SUPABASE_URL` = your Project URL
  - `VITE_SUPABASE_ANON_KEY` = your anon key
  - `VITE_PUBLIC_URL` = `https://<project>.pages.dev/` (or your custom domain), the address in the QR code
  - `VITE_CARDS_BASE_URL` = `https://<ref>.supabase.co/storage/v1/object/public/cards` (after you upload cards)
  - `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` = `1`

Every push to `main` redeploys. `public/_redirects` makes the single-page routes work.

**From your laptop:** fill `.env`, then `npm run build && npx wrangler pages deploy`.

## 3. Cards

```bash
npm run build && npm run preview       # terminal 1
npm run cards:render -- --upload       # terminal 2: renders 82 PNGs and uploads them to the public "cards" bucket
```

Then set `VITE_CARDS_BASE_URL` (above) so `/card/:id` downloads the pre-rendered files. Without it, the card page exports the PNG in the browser instead.

## 4. Night-of checklist

- [ ] Rehearse: presenter on the laptop, three or four friends’ phones on the QR code. Then **/admin → Clear all votes**.
- [ ] Sign in at `/admin` on the projector laptop with a presenter email, then open **Open presenter**. The top bar shows **Live · N** when connected.
- [ ] Check mobile signal in the room. A QR code is useless if phones can’t get online.
- [ ] Press **T** once to see the timer; press it again to hide it from the room.
- [ ] Keep `/admin` open on your phone to hide any wish that shouldn’t go on screen.
- [ ] After the event: `npm run live:pull` writes the People’s Choice winner into `results.json`; re-render that card.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Presenter says “Live voting is off” | Sign in at `/admin` with an email in `public.admins`, then reload `/present`. |
| Phones say “Can’t connect” | Anonymous sign-ins are off, or the anon key/URL env vars are wrong. |
| Phones don’t switch to a new vote | Realtime is off for `live_state`: rerun the last block of the migration. Phones also re-check every 8 seconds. |
| QR points to localhost | Set `VITE_PUBLIC_URL` and redeploy. |
