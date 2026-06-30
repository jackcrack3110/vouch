# Running Vouch locally

A step-by-step to get the app running on your machine. One-time setup is steps 1–5; daily use is step 6.

## 1. Prerequisites (already installed on your machine)

- Node.js ≥ 20 and pnpm ≥ 9 (`pnpm -v` should print 9.x)
- Accounts (all free tier): **Supabase**, **Cloudflare** (R2)

## 2. Create a Supabase project

1. supabase.com → New project. Note the project ref and DB password.
2. **Authentication → Providers → Phone**: enable it, and connect an SMS provider
   (MSG91 for India). For first local testing you can instead enable
   **Auth → Settings → "Enable phone confirmations"** off and use the
   **Email** provider, but the app UI is built for phone OTP.
3. **Project Settings → API**: copy `Project URL`, `anon` key, `service_role` key.
4. **Project Settings → API → JWT Settings**: copy the `JWT Secret`.
5. **Project Settings → Database → Connection string**: copy the **URI** (pooled,
   port 6543) for `DATABASE_URL` and the **direct** one (port 5432) for `DIRECT_URL`.

## 3. Create a Cloudflare R2 bucket (for photos/selfies)

1. Cloudflare dashboard → R2 → create bucket `vouch-media`.
2. R2 → Manage API Tokens → create an **S3 Auth** token; copy Access Key ID + Secret.
3. Note your R2 **Account ID**. For public photo serving, enable a public
   bucket/custom domain and use that as `R2_PUBLIC_BASE_URL`.

> You can skip R2 for a first run — auth, profiles, matching, and chat work
> without it. Photo upload and selfie verification need it.

## 4. Configure environment

```powershell
cd C:\Users\AyushShrivastava\vouch
Copy-Item .env.example .env
```

Fill `.env` (see comments in the file). Minimum to boot the API + auth:
`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_JWT_SECRET`, and the web `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.

## 5. Create the database tables

```powershell
pnpm install          # if you haven't already
pnpm db:generate
pnpm db:migrate       # creates all tables in your Supabase DB
```

## 6. Run it

```powershell
pnpm dev
```

- Web app → http://localhost:5173
- API health → http://localhost:3333/api/v1/health (should show `db: up`)

Onboard with your phone number → profile → photos → prompts → preferences →
selfie. You'll land on Home in a "verification pending" state.

## 7. Approve yourself (so you can browse)

Discovery is gated behind L2 (approved selfie). To approve verifications you
need an ADMIN account, and to actually match you need a **second** user.

Make yourself ADMIN (one time):

```powershell
pnpm db:studio        # opens Prisma Studio in the browser
```

Open the `users` table → find your row → set `role = ADMIN` → save.
Now Home shows an "Admin: verification queue" button where you can approve
selfies (yours and others').

To test matching + chat end-to-end, onboard a **second** user (another phone /
another browser profile), approve both, then like each other.

## Notes / gotchas

- **Render-style cold starts** don't apply locally — that's only the deployed API.
- If `/health` shows `db: down`, your `DATABASE_URL` is wrong or the project is paused.
- Real-time chat is only visible with two users in two browsers.
- Verify everything still compiles anytime: `pnpm build && pnpm typecheck && pnpm test`.
