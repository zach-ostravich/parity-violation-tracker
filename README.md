# Rate Parity Violation Tracker

A simple internal dashboard for revenue managers to log OTA rate parity violations and
track them through to resolution. Built with React + Vite + Tailwind on the frontend and
Supabase (Postgres + Storage) as the backend. Deployed for free on Netlify.

No login is required — anyone with the link can log and update violations. Don't put
anything more sensitive than rate/parity data in this tool.

## What it does

- **Log a Violation** — a form for RMs to record the hotel, OTA/channel, room type, dates,
  our rate vs. the OTA's rate, one or more screenshots, and their name.
- **All Violations** — a filterable table (by hotel, channel, status) where anyone can open
  a violation, update its status (New → In Review / Disputed → Resolved), assign an owner,
  and add progress notes.
- **Dashboard** — open violation counts by status, estimated open rate leakage, the
  worst-offending OTAs, the hotels with the most violations, and a recent-activity feed.

Hotels are pre-seeded with the current Aparium portfolio (Crossroads, Detroit Foundation,
Hewing, Hotel Haya, Populus Denver, Populus Seattle, Hotel Heron, Jasper, Surety, Hotel
Granada, Clayton Members Club & Hotel) — add or edit these directly in the `hotels` table
in Supabase as the portfolio changes.

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a free account/project.
2. Once the project is ready, go to **SQL Editor → New query**, paste the entire contents
   of `supabase/schema.sql` from this folder, and run it. This creates the `hotels` and
   `violations` tables, seeds the hotel list, and sets permissions so the app works without
   login.
3. Go to **Project Settings → API**. You'll need two values for step 3 below:
   - **Project URL**
   - **anon public** key (NOT the `service_role` key — never expose that one client-side)

## 2. Create the screenshot storage bucket

1. In Supabase, go to **Storage → Buckets → New bucket**.
2. Name it exactly `violation-screenshots` and mark it **Public**.
3. Back in **SQL Editor**, run this (also included, commented out, at the bottom of
   `schema.sql`):

   ```sql
   create policy "screenshots_insert_only"
   on storage.objects for insert
   with check (bucket_id = 'violation-screenshots');
   ```

   This is intentionally insert-only rather than a broad "for all" policy — Supabase's
   Advisor will flag `for all`/`using (true)` here as allowing anyone to list every file in
   the bucket. Downloads still work fine without a SELECT policy, since the bucket itself
   is public.

## 3. Run it locally (optional, to preview before deploying)

```bash
cd parity-tracker
cp .env.example .env
# edit .env and paste in your Supabase Project URL and anon key
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

## 4. Deploy to Netlify

**Easiest path — no GitHub required:**

1. `npm run build` locally (creates a `dist/` folder).
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Deploy manually**,
   and drag the `dist` folder in.
3. Once deployed, go to **Site configuration → Environment variables** and add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Trigger a redeploy (Deploys → Trigger deploy → Deploy site) so the env vars take effect
   in the build.

**Recommended path — connect a GitHub repo (so future edits auto-deploy):**

1. Push this folder to a new GitHub repo.
2. In Netlify: **Add new site → Import an existing project**, pick the repo.
3. Build command: `npm run build` · Publish directory: `dist` (already set in
   `netlify.toml`).
4. Add the same two environment variables as above before the first deploy.
5. Deploy. Every future `git push` redeploys automatically.

Once deployed, share the Netlify URL with your revenue managers — that's the one-stop
shop.

## Editing the hotel list or OTA options later

- **Hotels**: edit rows directly in the Supabase Table Editor (`hotels` table), or re-run
  an `insert into hotels (...)` statement in the SQL Editor.
- **OTA/channel dropdown options**: edit the `OTA_OPTIONS` array in
  `src/lib/constants.js`, then redeploy.

## Notes on the "no login" tradeoff

This was built as an open, link-based internal tool for speed of adoption. That means:

- Anyone with the URL can view, add, and edit violations — there's no per-user
  authentication or audit trail beyond the free-text "Reported By" / "Assigned To" fields.
- If this becomes sensitive enough to need real access control, Supabase Auth (email/
  magic-link or SSO) can be layered in later without rebuilding the schema — ask and this
  can be added.
