# Calf Rehab Tracker — FULL (GitHub Pages + PWA + Coach Dashboard + Supabase)

This repository is preconfigured to deploy cleanly to GitHub Pages at:
https://danmorgan6.github.io/Calf/

## Key fixes included
- ✅ HashRouter (prevents blank page on GitHub Pages)
- ✅ Vite base set to /Calf/
- ✅ PWA support (installable on iOS/Android)
- ✅ Coach Dashboard route (#/coach)
- ✅ gh-pages deployment script

## 1) Run locally
```bash
npm install
npm run dev
```

## 2) Deploy to GitHub Pages
```bash
npm run deploy
```
Then visit:
- https://danmorgan6.github.io/Calf/#/
- Coach dashboard: https://danmorgan6.github.io/Calf/#/coach

## 3) Enable Supabase (multi-athlete)
Copy `.env.example` to `.env` and fill in:
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY

Then redeploy (env vars are not embedded in the client build unless set at build time).

### Required Supabase tables + RLS
Run this in Supabase SQL editor:

```sql
create table if not exists athletes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists rehab_progress (
  athlete_id uuid primary key references athletes(id) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table athletes enable row level security;
alter table rehab_progress enable row level security;

create policy "athletes owner can read" on athletes
for select using (auth.uid() = owner);

create policy "athletes owner can write" on athletes
for insert with check (auth.uid() = owner);

create policy "athletes owner can update" on athletes
for update using (auth.uid() = owner);

create policy "athletes owner can delete" on athletes
for delete using (auth.uid() = owner);

create policy "progress owner can read" on rehab_progress
for select using (auth.uid() = owner);

create policy "progress owner can write" on rehab_progress
for insert with check (auth.uid() = owner);

create policy "progress owner can update" on rehab_progress
for update using (auth.uid() = owner);

create policy "progress owner can delete" on rehab_progress
for delete using (auth.uid() = owner);
```

## PWA install
- Android (Chrome): Menu → Install app
- iOS (Safari): Share → Add to Home Screen
