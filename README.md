# Calf Rehab Tracker (Option 1) + Supabase multi-athlete sync

This is a Vite + React app that implements the full 6‑phase REBUILD calf programme tracker:
- 6 phases
- pain monitoring guide
- exit criteria per phase
- phase lock (can’t progress or tick later phases until prior phase exit criteria complete)
- return-to-play reintegration guidance
- progress persistence

## Run locally

```bash
npm install
npm run dev
```

## Supabase (optional, enables multi-athlete tracking)

If you **don’t** configure Supabase, the app works with localStorage only.

### 1) Create a Supabase project
Create a new project in Supabase and copy:
- Project URL
- anon public key

Create `.env` in the project root:

```bash
VITE_SUPABASE_URL="https://YOURPROJECT.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_ANON_KEY"
```

(See `.env.example`.)

### 2) Create tables

Run this SQL in Supabase SQL Editor:

```sql
-- Athletes owned by a user (coach can be the owner)
create table if not exists athletes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- One progress record per athlete (upserted)
create table if not exists rehab_progress (
  athlete_id uuid primary key references athletes(id) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- RLS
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

### 3) Enable Auth
In Supabase Auth:
- Enable Email (OTP / magic link). This app uses email OTP sign-in.

## Deploy
- Push to GitHub
- Deploy to Vercel/Netlify
- Add the same environment variables in the host

