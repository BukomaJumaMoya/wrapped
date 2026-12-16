# Deploy (the simple way)

Two free accounts, all in the browser, about 20 minutes. No command line.

- **Supabase** holds the votes, names and photos.
- **Cloudflare Pages** hosts the site and rebuilds it every time the GitHub repo changes.

## 1. Supabase

1. Go to <https://supabase.com>, sign in with GitHub, **New project**. Name it `kitante-wrapped`, set a database password (save it somewhere), pick the region closest to Uganda (e.g. *Europe (Frankfurt)* or *Europe (London)*), **Create**.
2. When it’s ready: **SQL Editor** → **New query**. Open [`supabase/setup.sql`](../supabase/setup.sql) on GitHub, copy all of it, paste it in.
3. On the last line, replace `you@example.com` with your email (the one you’ll use to run the show). Add more lines for anyone else who may run it. Click **Run**. It should say *Success*.
4. **Authentication → Sign In / Providers**: switch on **Allow anonymous sign-ins** and click **Save**. (Email is on by default; leave it.)
5. **Project Settings → Data API** (or **API**): keep this tab open. You need the **Project URL** and the **anon public** key.

## 2. Cloudflare Pages

1. Go to <https://dash.cloudflare.com>, sign up or sign in.
2. **Workers & Pages → Create → Pages → Connect to Git**. Connect your GitHub account and choose the `wrapped` repo.
3. Build settings:
   - Framework preset: **Vite** (or None)
   - Build command: `npm run build`
   - Build output directory: `dist`
4. **Environment variables** → add two:
   - `VITE_SUPABASE_URL` = the Project URL from Supabase
   - `VITE_SUPABASE_ANON_KEY` = the anon public key
5. **Save and Deploy**. After a couple of minutes you get an address like `https://kitante-wrapped.pages.dev`. That is your site.

## 3. Connect the two

Back in Supabase: **Authentication → URL Configuration**
- **Site URL**: your Pages address, e.g. `https://kitante-wrapped.pages.dev`
- **Redirect URLs** → **Add URL**: `https://kitante-wrapped.pages.dev/admin`

## 4. Try it

1. Open `https://<your-site>/admin`, enter your email, click **Email me a sign-in link**, open the link from your inbox **on the same device**. You’re now the presenter.
2. Fill in **Winners & nominees** and **People & photos** (see [guide.md](guide.md)).
3. Open **Open presenter**. The top bar shows **Live · 0**.
4. Open `https://<your-site>/` on your phone, using mobile data. The presenter’s count goes up, and the **Grab your phone** scene shows a QR code for that address.

Every change pushed to `main` on GitHub redeploys automatically.

## Later (optional)

- **Custom domain**: Pages project → Custom domains. Then update the Site URL and redirect URL in Supabase.
- **Print-quality cards for everyone at once**: see “Render all cards” in the README. Not needed: the Download button on each card page makes the PNG in the browser.

## Troubleshooting

| What you see | Fix |
| --- | --- |
| Presenter says “Live voting is off” | Sign in at `/admin` with an email from the setup SQL, then reload `/present`. |
| The sign-in email link opens localhost or an error | Set the Site URL and Redirect URL in Supabase step 3. |
| Phones say “Can’t connect” | Anonymous sign-ins are off (Supabase step 1.4), or the two env vars are wrong. Fix, then **Retry deployment** in Cloudflare. |
| Phones don’t switch to the next vote | Pull down to reload the page. Phones also re-check on their own every 8 seconds. |
| Names or photos don’t show on the show | Reload `/present` after saving in `/admin`. |
