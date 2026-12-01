# Versatile — Architecture and conventions

## Stack

Next.js 16 (App Router, cache components) · React 19 · Tailwind v4 · next-intl (ar/en) · Zod.
Planned: PostgreSQL + Drizzle, Better Auth, Cloudflare R2. A Rust service may come later for heavy media work.

## Folder map

`(new)` = created by the roadmap; everything else exists today.

```
app/
  (auth)/signin, (auth)/join          # existing, each with loading.tsx
  (app)/onboarding/                   # (new, M3) signed-in area
  (app)/explore/                      # (new, M1) feed of showcase cards
  (public)/[handle]/                  # (new, M5) public profile
  api/                                # (new, only when a public REST API is needed)
components/
  ui/                                 # primitives (Skeleton, Logo, ...)
  auth/                               # auth screens and their skeleton
  app/                                # (new, M1) AppNav (bottom bar / side rail), AccountMenu, SettingsDialog + panels
  showcase/                           # (new, M1) ShowcaseCard (grid), showcase-feed.tsx (server)
    feed/                             # (new, M1) Feed, ShowcasePost, slides, actions, feed skeleton
  onboarding/                         # (new, M3)
modules/                              # domain logic, no React
  showcase/   schema.ts  repository.ts  mock-repository.ts   # (new, M0)
  identity/   schema.ts  mock-session.ts                        # (new, M1) current user; real session in M2
  skills/     catalog.ts                                        # (new, M1) skill slugs; names live in messages ("Skills.<slug>")
  profile/   proofs/   onboarding/                              # (new, per milestone)
lib/
  auth/                               # existing validation helpers
  data/index.ts                       # (new) chooses the repository implementation
  auth/server.ts, client.ts           # (M2) Better Auth instance and browser client
  email/                              # (M2) Resend sender; console + .data/outbox.jsonl in development
  env.ts                              # (M2) validated environment, read lazily
  media.ts                            # (new) storage key -> URL, duration/hostname helpers
public/mock/                          # (new, dev only) sample media; delete in M4
db/  drizzle/  proxy.ts  instrumentation.ts   # (M2) Drizzle schema (db/schema), SQL migrations, cookie gate, boot-time migrations
i18n/  messages/  constants/  types/  # existing
docs/                                 # ROADMAP.md, ARCHITECTURE.md
```

## Layering

```
app/ routes and components  →  modules/<domain>/actions (validate + authorize)
                            →  repository interface  →  mock | database implementation
```

- `app/` and `components/` stay thin: no SQL, no business rules.
- Each domain in `modules/<domain>/` has: `schema.ts` (Zod, the single source of types), `repository.ts` (interface),
  an implementation (`mock-repository.ts` now, `db-repository.ts` in M2), and `actions.ts` (server actions) when it writes data.
- `lib/data` is the only place that picks the implementation (`DATA_SOURCE=mock|db`), so swapping mock for real data touches one file.
- Types come from Zod (`z.infer`), never hand-duplicated.

## UI conventions (lessons from the auth screens)

- **RTL:** use logical utilities (`ms-`, `ps-`, `start-`, `end-`, `text-start`). Hard-coded `left/right` and `dir="ltr"` wrappers broke
  the layout; use `dir="ltr"` only on the input element of numeric/email fields, with `rtl:` variants for padding and alignment.
- **Selected state:** icons turn solid (`components/ui/nav-icons.tsx`: Compass, SquarePlus, User, Palette, Accessibility, ShieldCheck; Search gets a heavier stroke).
- **Performance:** no `backdrop-blur` over media or on persistent bars (it is re-computed on every video frame); the settings popup pauses playing videos while open.
- **Radius scale:** only 24 / 16 / 12 / 8 / 6 / 4 / 3 / 2 px, plus `rounded-full` for circles (avatars). No in-between values.
- **Surfaces and buttons follow the auth kit:** cards have no stroke (separation comes from background tone); primary action = gray
  (`bg-neutral-700`), secondary = transparent with a subtle hover ("Continue with third-party"); press feedback via `whileTap` with `FAST_EASE`.
- **Fonts:** self-hosted in `app/fonts` through `next/font/local` (Inter latin, Readex Pro arabic, Geist Mono latin), with `adjustFontFallback: false`
  so no `local()` faces are generated. Font options must be literals (evaluated at build time). Production serves them with an immutable
  one-year cache header, so each file downloads once per version.
- **Loading:** every route has a `loading.tsx` whose skeleton mirrors the real layout (same wrappers, spacing, control heights).
  Skeletons are flat blocks with a pulse (no borders or shadows); static parts of the page are rendered for real.
- **User-written text** (names, headlines, titles, notes) gets `dir="auto"`, so an English headline in an Arabic page keeps its own direction.
- **Media:** one active post plays at a time; videos start muted; honor `prefers-reduced-motion` (no autoplay); media failures fall back to a placeholder
  (check on mount too: errors fired before hydration never reach React handlers). Timelines (audio waveform) stay LTR in RTL.
- **Copy:** no user-facing string in components; add keys per feature namespace in both `messages/en.json` and `messages/ar.json`.
- **Files:** components in kebab-case files, one exported component per file where practical.

## Security rules

- **Layouts do not protect pages.** They render in parallel with the page, so a layout redirect cannot hold back content. Any component or
  function that reads private data calls `requireUser()` (modules/identity/current-user.ts) itself.

- Verify the session in the data layer / server actions on every read and write. The proxy (`proxy.ts`) is only for redirects:
  protection in the proxy alone can be bypassed.
- Validate every input with the module's Zod schema on the server, even if the client already did.
- Rate-limit auth, OTP, invitation ("coffee") and upload-signing endpoints.
- Uploads: presigned URLs with fixed size/type limits; never trust the client file name or MIME type.

## Testing

- `modules/` logic: unit tests (Vitest). Add Playwright for the main flows (join, onboarding, create proof) before the beta.
