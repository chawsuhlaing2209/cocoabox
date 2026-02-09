## ChocoBox

ChocoBox is a small, warm cream web app for sending and receiving anonymous “chocolate” messages. It is built with **Next.js App Router + TypeScript + Tailwind CSS v4 + Supabase**, and is designed to be deployable to Vercel.

There is **no authentication**: all flows are anonymous and keyed only by box ids and soft locks.

---

## Tech stack

- **Framework**: Next.js 16 (App Router) with TypeScript
- **Styling**: Tailwind CSS v4 + token-based design system (`src/design`)
- **Fonts**: Baloo 2 (headings), Inter (body) via `next/font`
- **Backend storage**: Supabase (Postgres + Supabase JS client)

---

## Getting started locally

From the `chocobox` directory:

```bash
npm install
npm run dev
```

Then open `http://localhost:3000` in your browser.

The main flows:

- `/` – Landing with CTAs for Send / Receive / Open
- `/send` – Send flow wizard
- `/receive` – Receive flow wizard
- `/open` – Paste a link or id to open a box
- `/box/[id]` – Box view, unlock ritual, chocolates grid, bloom interactions

---

## Environment variables

Create a `.env.local` file in the `chocobox` folder with:

```bash
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
```

Notes:

- `NEXT_PUBLIC_SUPABASE_URL` – Found in Supabase under **Project Settings → API → Project URL**.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` – Found in Supabase under **Project Settings → API → anon public key**.

These are used by `src/lib/supabaseClient.ts` via `@supabase/supabase-js`.

---

## Supabase schema

Create a new SQL query in the **Supabase SQL editor** and paste the following. This will create the exact tables expected by the app.

```sql
-- Enable pgcrypto (for gen_random_uuid) if not already enabled
create extension if not exists "pgcrypto";

-- Boxes: one row per ChocoBox
create table if not exists public.boxes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid null,
  mode text not null check (mode in ('send', 'receive')),
  box_design integer not null,
  wrap_design integer not null,
  max_chocolates integer not null,
  opened_at timestamptz null,
  bloom_count integer not null default 0,
  sender_key_hash text null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Access locks: one row per box controlling how it unlocks
create table if not exists public.access_locks (
  box_id uuid primary key references public.boxes(id) on delete cascade,
  lock_type text not null check (lock_type in ('two_channel', 'hold')),
  secret_hash text null,
  cocoa_code_hash text null,
  claimed_by text null,
  claimed_at timestamptz null
);

-- Chocolates: individual pieces inside a box
create table if not exists public.chocolates (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references public.boxes(id) on delete cascade,
  slot_index integer not null,
  design_id integer not null,
  message text not null,
  state text not null check (state in ('wrapped', 'opened', 'bloomed')),
  created_by text null,
  opened_at timestamptz null,
  bloomed_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (box_id, slot_index)
);

-- Anonymous senders: per-box contribution caps
create table if not exists public.anonymous_senders (
  box_id uuid not null references public.boxes(id) on delete cascade,
  anon_id text not null,
  contribution_count integer not null default 0,
  primary key (box_id, anon_id)
);

-- Helpful indexes
create index if not exists idx_chocolates_box_id
  on public.chocolates (box_id);

create index if not exists idx_access_locks_box_id
  on public.access_locks (box_id);
```

No RLS policies are required for this scaffold; you can keep all four tables with the default open access for now.

---

## Design tokens and styling

- **Token source**: `src/design/tokens.json` (Figma-style tokens with `$value` / `$type` and `{refs}`).
- **TypeScript adapter**: `src/design/tokens.ts` flattens and resolves tokens and exposes:
  - `tokens` – flat map like `color.semantic.bg`, `shadow.semantic.card`, etc.
  - `tokenVar(path)` – returns the CSS variable reference, e.g. `"var(--color-semantic-bg)"`.
- **CSS variables**: `src/design/globals.css`:
  - Imports Tailwind (`@import "tailwindcss";`).
  - Defines base and semantic tokens as CSS variables (e.g. `--color-semantic-bg`).
  - Applies global background, text color, and default border color.

Components use these tokens via CSS variables and Tailwind arbitrary values, e.g.:

- `bg-[var(--color-semantic-surface)]`
- `text-[var(--color-semantic-textMuted)]`
- `rounded-[var(--radius-base-xl)]`
- `shadow-[var(--shadow-semantic-card)]`

No ad-hoc color literals are used for semantic styling.

---

## Supabase data helpers

The Supabase client and data helpers live under `src/lib`:

- `supabaseClient.ts` – `getSupabaseClient()` wrapper around `createClient`, using the env vars above (no auth persistence).
- `anon.ts` – `getOrCreateAnonId()` which stores an anonymous id in `localStorage` under `chocobox_anon_id`.
- `db.ts` – typed helpers wrapping all database access:
  - `createSendBox(payload)`
  - `createReceiveBox(payload)`
  - `addAnonymousChocolate(boxId, slotIndex, designId, message)`
  - `getBox(boxId)`
  - `claimUnlock(boxId, lockInput)`
  - `markBoxOpened(boxId)`
  - `bloomChocolate(boxId, chocolateId)`
  - `openChocolate(chocolateId)`

These functions are used directly from client-side pages to keep the scaffold simple and easy to iterate.

---

## Running in production / Vercel deployment

1. Push this repo to GitHub, GitLab, or Bitbucket.
2. In Vercel, create a new project and import the `chocobox` app.
3. Set the following environment variables in the Vercel project:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Make sure the Supabase schema above has been applied to your project.
5. Deploy – Vercel will run `npm install` and `npm run build` automatically.

Once deployed, you can:

- Share `/send` and `/receive` flows for creating new boxes.
- Use `/open` or direct `/box/[id]` links to open and bloom chocolates.
