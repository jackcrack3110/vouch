# Vouch (working name)

[![CI](https://github.com/jackcrack3110/vouch/actions/workflows/ci.yml/badge.svg)](https://github.com/jackcrack3110/vouch/actions/workflows/ci.yml)

> Meet people worth vouching for. — A trust-first dating PWA. Bootstrapped MVP.

This monorepo holds everything for the Vouch MVP. The MVP exists to validate **five hypotheses** and nothing else:

1. Users complete profiles · 2. Users match · 3. Users chat · 4. Users submit trust signals · 5. Trust signals improve perceived quality.

If a change doesn't serve one of those, it's out of scope for the MVP.

---

## Tech stack (all free tiers; target ₹0–₹1,000/mo)

| Layer                      | Tech                                                                   |
| -------------------------- | ---------------------------------------------------------------------- |
| Frontend                   | React + TypeScript + Vite + PWA → **Vercel Free**                      |
| Backend                    | NestJS modular monolith → **Render Free** (Railway only if limits hit) |
| Auth                       | **Supabase Auth** (phone OTP, sessions, JWT) — we don't build auth     |
| Database                   | **Supabase Postgres** + Prisma                                         |
| Jobs                       | **pg-boss** + `pg_cron` (no Redis in MVP)                              |
| Storage                    | **Cloudflare R2**                                                      |
| CDN/DNS                    | **Cloudflare Free**                                                    |
| Errors / analytics / email | Sentry / PostHog / Resend (free tiers)                                 |
| Payments                   | Razorpay (single PREMIUM plan)                                         |

## Repository structure

```
vouch/
├── apps/
│   ├── api/                 NestJS modular monolith (REST + WS later)
│   │   └── src/
│   │       ├── config/      env validation (zod)
│   │       ├── health/      /api/v1/health (also keep-warm target)
│   │       └── main.ts
│   └── web/                 React + Vite PWA
│       └── src/
├── packages/
│   ├── database/            Prisma schema + client (@vouch/database)
│   │   └── prisma/schema.prisma
│   └── shared/              domain constants, enums, trust engine (@vouch/shared)
│       └── src/trust.ts     locked trust-score formula (m=.75, α=10, τ=365, C_min=.30)
├── .github/workflows/ci.yml
├── render.yaml · vercel.json
├── turbo.json · pnpm-workspace.yaml · tsconfig.base.json
└── .env.example
```

## Prerequisites

- Node.js ≥ 20, pnpm ≥ 9 (`npm i -g pnpm`)
- A Supabase project (free), Cloudflare account (R2 + DNS), Vercel + Render accounts

## First-time setup

```bash
pnpm install
cp .env.example .env          # fill in Supabase + R2 + Razorpay values
pnpm db:generate              # generate Prisma client
pnpm db:migrate               # create tables in your Supabase DB (uses DIRECT_URL)
```

> In Supabase: enable **Phone Auth** and configure an SMS provider (MSG91 for India, or use Firebase free quota). Create the `vouch-media` bucket in Cloudflare R2.

## Daily development

```bash
pnpm dev          # runs api (:3333) + web (:5173) via turbo
pnpm lint         # eslint across the monorepo
pnpm typecheck    # tsc --noEmit everywhere
pnpm test         # vitest (shared trust-engine tests, etc.)
pnpm format       # prettier write
pnpm db:studio    # Prisma Studio (inspect data)
```

Verify the wiring: open http://localhost:5173 (PWA shell) and http://localhost:3333/api/v1/health (should report `db: up`).

## Workflow conventions

- **Branches:** `main` is deployable. Work on `feat/*`, `fix/*`, `chore/*`.
- **PRs:** CI (`.github/workflows/ci.yml`) must pass: format → lint → typecheck → test → build → Prisma validate.
- **Migrations:** never edit applied migrations. `pnpm db:migrate` for new changes; CI/prod uses `pnpm db:deploy`.
- **Secrets:** only in `.env` (gitignored) and platform dashboards. Never commit real keys.
- **Scope discipline:** do not add features outside the locked MVP scope without explicit sign-off.

## Deployment

- **Web → Vercel:** import repo, root = `apps/web`, uses `vercel.json`. Set `VITE_*` env vars.
- **API → Render:** `render.yaml` blueprint (Singapore region). Set server env vars in dashboard.
- **DB → Supabase:** run `pnpm db:deploy` against `DIRECT_URL` (CI step or manual).
- **Keep-warm:** add a free cron-job.org GET to `{API_URL}/api/v1/health` every ~10 min (Render Free sleeps when idle).

## Roadmap (≈10 weeks, solo)

Sprint 0 ✅ scaffold → 1 auth+profiles → 2 verification+discovery → 3 matching+chat → 4 reputation engine → 5 reports/moderation + payments + DPDP → closed beta.

## Non-negotiable product rules (baked into the schema)

- **No free-text about other people, anywhere.** Reputation = structured signals only.
- **Negative signals are never shown publicly** — they affect ranking + trust internally.
- **Reviews are double-blind** (sealed until both submit or window closes).
- **Interaction is system-verified** (ghosters can't dodge accountability).
- **`audit_log` is append-only** (DPDP legal defense).
- New users show **🌱 Building Reputation**, never a low score.
