# M2 — Real identity and data: setup and design

## What is in place

- **Database:** PostgreSQL through Drizzle (`db/`). Migrations are plain SQL in `drizzle/`.
  Without `DATABASE_URL` (development only) an embedded Postgres (PGlite, stored in `.data/pglite`) is used, so nothing has to be installed.
- **Auth:** Better Auth 1.7 (`lib/auth/server.ts`) with email + password and one-time codes (`emailOTP` plugin):
  join → code by email → signed in; sign in; sign out; forgot password (code → new password).
- **Profile:** every user gets a `profile` row (handle, display name, avatar). The handle is generated and the display name is the
  email's local part until onboarding (M3) lets the person choose.
- **Sessions:** `modules/identity/current-user.ts` (`getCurrentUser`, `requireUser`) verifies the cookie against the database.
  `proxy.ts` only redirects visitors without a cookie.
- **Email:** `lib/email` sends through Resend; in development it prints to the terminal and appends to `.data/outbox.jsonl`.
- **Phone sign-in:** off (see "Not done yet"). The screens start on email and hide the phone switch.

## Install

```bash
npm i better-auth drizzle-orm pg
npm i -D drizzle-kit @types/pg tsx @electric-sql/pglite
```

`package.json` scripts:

```json
"db:generate": "drizzle-kit generate",
"db:migrate": "tsx scripts/migrate.ts",
"db:studio": "drizzle-kit studio"
```

`next.config.ts` (keep your existing options, add this one):

```ts
serverExternalPackages: ["@electric-sql/pglite", "pg"],
```

`.gitignore`: add `.data/`. Copy `.env.example` to `.env.local`.

After changing a file in `db/schema/`: `npm run db:generate`, review the SQL, commit it, then `npm run db:migrate`.

## Local development

`npm run dev` with no env at all works: embedded database, codes appear in the terminal.
To use a real Postgres, set `DATABASE_URL` and run `npm run db:migrate` once.

Migrations run when the server **boots**, not on hot reload. After pulling or copying a change that adds a file to `drizzle/`,
stop the dev server and start it again. With the embedded database do not run `npm run db:migrate` while the dev server is running
(the database has a single connection); stop the server first or just restart it.

## Troubleshooting (development)

- **`PGlite failed to initialize properly` at boot:** the embedded database was left in a bad state (a second dev server on the same
  folder, or a killed process). Stop every Node process, delete `.data/pglite` (development data only) and start again.
- **`Invalid origin` from Better Auth:** only happens when the app is opened from an address other than localhost (for example the
  network address). Set `BETTER_AUTH_URL` in `.env.local` to the address you use. Localhost on any port works without it.
- **The sign-up code did not arrive:** in development the email is printed in the server log and appended to `.data/outbox.jsonl`.

## Developer scripts

```bash
npm run db:set-type -- <email> <viewer|talent|business>        # change an account type
npm run db:badge -- <grant|revoke> <email> <identity|...>      # manage badges (only identity is shown in the UI)
npm test                                                       # unit tests; engagement and badge tests run the real migrations
```

## Staging / production

1. Create a Postgres database (Neon or Supabase; pick the region nearest your users) and set `DATABASE_URL`
   (add `?sslmode=require` if the provider needs it).
2. Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (the exact public origin), `RESEND_API_KEY`, `EMAIL_FROM`
   (verify the sending domain in Resend: SPF/DKIM).
3. Run `npm run db:migrate` as a deploy step (or set `AUTO_MIGRATE=true`).
4. The server refuses to start in production when a required variable is missing, and says which.
5. Behind a proxy or CDN, make sure the client IP arrives in `x-forwarded-for` (rate limits are per IP).

## Security design (what was tested)

- Joining, signing in and requesting a reset answer identically for known and unknown addresses (no account enumeration).
  Joining with an existing address looks the same on screen; the owner receives an email instead.
- No session exists until the email is confirmed (`requireEmailVerification`), so nobody can squat someone else's address.
- Codes: 6 digits, 10 minutes, 5 attempts, stored hashed. Passwords: scrypt, 8–128 characters.
- Rate limits are stored in the database (hold across serverless instances): sign in 10/min, join 10/h, sending a code 3/min,
  checking a code 10/min, per IP.
- Cookie: `HttpOnly`, `SameSite=Lax`, `Secure` in production. Cross-origin POSTs are rejected (403).
- **A layout is not protection.** Layouts and pages render in parallel, so a check in a layout does not hold back the page's content
  (a forged cookie got the feed in the HTML until the data layer checked too). Every function or component that reads private data
  calls `requireUser()` itself.
- Verified against both the embedded database and a real PostgreSQL server (same migrations, same flows).

## Not done yet

- **Phone sign-in (M2b):** needs an SMS/WhatsApp provider (Egyptian operators filter SMS; register a sender ID first) and a code step in
  the join flow. The adapter slot is `lib/email`'s sibling `lib/sms` (to be added) plus Better Auth's `phone-number` plugin.
- Per-account throttling and lockout (M6): the current limits are per IP only.
- Emails are bilingual in one message; sending in the visitor's language needs the locale passed to the server.
- Account deletion, session list / "sign out everywhere", changing the email.
- Social providers ("Continue with third-party") are still the placeholder.
- A staging deployment (needs your hosting choice).
