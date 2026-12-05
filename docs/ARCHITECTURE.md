# Versatile — Architecture and conventions

## Stack

Next.js 16 (App Router, cache components) · React 19 · Tailwind v4 · next-intl (ar/en) · Zod.
Planned: PostgreSQL + Drizzle, Better Auth, Cloudflare R2. A Rust service may come later for heavy media work.

## Folder map

`(new)` = created by the roadmap; everything else exists today.

```
app/
  (auth)/signin, (auth)/join          # existing, each with loading.tsx
  (flow)/onboarding/                  # focused flows for signed-in users (no navigation)
  (app)/explore/                      # (new, M1) feed of showcase cards
  (public)/[handle]/                  # (new, M5) public profile
  api/                                # (new, only when a public REST API is needed)
components/
  ui/                                 # primitives (Skeleton, Logo, ...)
  auth/                               # auth screens and their skeleton
  app/                                # (new, M1) AppNav (bottom bar / side rail), AccountMenu, SettingsDialog + panels
  showcase/                           # (new, M1) ShowcaseCard (grid), showcase-feed.tsx (server)
    feed/                             # (new, M1) Feed, ShowcasePost, slides, actions, feed skeleton
  onboarding/                         # onboarding flow and its skeleton
modules/                              # domain logic, no React
  showcase/   schema.ts  repository.ts  mock-repository.ts   # (new, M0)
  identity/   schema.ts  mock-session.ts                        # (new, M1) current user; real session in M2
  engagement/ policy.ts  service.ts  store.ts  actions.ts        # likes and coffee invitations; the policy is shared by UI and server
  badges/     types.ts  schema.ts  select.ts  store.ts           # verification badges (grey identity badge visible today)
  skills/     catalog.ts                                        # (new, M1) skill slugs; names live in messages ("Skills.<slug>")
  onboarding/ rules.ts  service.ts  actions.ts  types.ts        # onboarding stages, input rules (shared by form and server)
  uploads/    policy.ts  image.ts  service.ts  actions.ts         # direct-to-storage uploads, validation and re-encoding
  showcase/   publish.ts  db-repository.ts  limits.ts  actions.ts  # saving cards (drafts, edits), ownership checks, the database feed
  profile/    queries.ts                                        # public profile, people search, received invitations
lib/
  auth/                               # existing validation helpers
  data/index.ts                       # (new) chooses the repository implementation
  auth/server.ts, client.ts           # (M2) Better Auth instance and browser client
  email/                              # (M2) Resend sender; console + .data/outbox.jsonl in development
  env.ts                              # (M2) validated environment, read lazily
  media.ts                            # (new) storage key -> URL, duration/hostname helpers
public/mock/                          # sample media for the bundled sample cards (development only)
db/  drizzle/  proxy.ts  instrumentation.ts   # (M2) Drizzle schema (db/schema), SQL migrations, cookie gate, boot-time migrations
i18n/  messages/  constants/  types/  # existing
docs/                                 # ROADMAP.md, PLAN.md (status), ARCHITECTURE.md, M2-SETUP.md
scripts/                              # migrate, set-account-type, badge (developer tools)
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

## Accounts, engagement and badges

- `profile.account_type` is `viewer | talent | business`. Visibility of actions follows it (`visibleActions`), and the server re-checks
  every write (`likeDenial`, `coffeeDenial`). Adding an action means adding its rule to `modules/engagement/policy.ts` first.
- Engagement writes go through `modules/engagement/service.ts` (injectable repository, so tests run against the real migrations on an
  embedded database); `actions.ts` only resolves the signed-in user.
- Badges are explicit records in `badge` (never inferred). `pickTopBadge` chooses what to show; `VISIBLE_BADGE_TYPES` controls which
  types the UI renders. A new badge type needs a shape, a text name and a hint in `components/ui/verification-badge.tsx` and messages.
- Shared constants for CHECK constraints live in plain files (`modules/*/types.ts`) so the Drizzle schema and Zod read one list.

## Onboarding

- The `(app)` layout sends any account whose `onboarding_stage` is not `done` to `/onboarding`; the onboarding page sends finished accounts to `/explore`. New protected pages need no extra code.
- Type and basic information are mandatory (`skipOnboarding` refuses before them); only the field/organization step can be skipped.
- Each step is a server action that validates with `modules/onboarding/rules.ts` (the form uses the same functions) and checks the stage, so steps cannot be skipped or replayed by hand.
- Handle rules live in `rules.ts` (`validateHandle`, `RESERVED_HANDLES`); add a name to the reserved list whenever a new top-level route is created.

## Profiles, search and share previews

- `app/(public)/[handle]` is the only public page: it is outside the signed-in layout, which shows the app navigation to signed-in visitors and a plain header to everyone else. New top-level routes must be added to `RESERVED_HANDLES` in `modules/onboarding/rules.ts`.
- `getProfilePageData(handle)` is a `"use cache"` function tagged `profile:<handle>` (60 s, plus `updateTag` in the card actions): visitors share one cached read, and `generateMetadata` uses the same function. The owner's view (drafts, invitations) is read fresh.
- The share image (`/api/og/[handle]`) is drawn by `next/og`, which lays out words left to right: `lib/og/bidi.tsx` orders words and mixed-direction runs itself. Fonts are static TTF copies of the app's fonts (`app/api/og/fonts`); the files are read on the first request, never at import time.
- Public queries return an explicit `PublicProfile` shape (no email, no internal flags); search escapes LIKE wildcards (`likePattern`) and never returns drafts.
- Database reads in pages call `await connection()` first, so prerendering and the development validation renders stop before any query.

## Storage

- `lib/storage` is the only code that knows about R2 or the disk: `getStorage()` returns R2 when the `R2_*` variables are set, the local disk in development. Both implement `ObjectStorage` (presign, head, get, put, delete), so tests and development run the same paths as production.
- Keys are generated by the server (`uploads/<user>/<id>` raw, `images/<user>/<id>.webp` and `_thumb.webp` processed) and every storage call validates them. Raw uploads are never public and never served.
- Browsers never receive storage credentials: only a presigned URL for one object of one type and size.
- `mediaUrl()` resolves a key to the CDN (`NEXT_PUBLIC_MEDIA_BASE_URL`) or, in development, to the local route. User images are already optimized WebP, so they are rendered `unoptimized`.
- Client components import limits from plain modules (`modules/showcase/limits.ts`, `modules/uploads/policy.ts`), never from files that touch the database.

## Media

- Anything that makes sound (video, audio) pauses in its effect cleanup, not only when it scrolls away: with cache components the previous
  route stays mounted but hidden after a navigation, so sound would otherwise continue. Sign out uses a full page navigation so no
  signed-in state or media survives it.

## UI conventions (lessons from the auth screens)

- **RTL:** use logical utilities (`ms-`, `ps-`, `start-`, `end-`, `text-start`). Hard-coded `left/right` and `dir="ltr"` wrappers broke
  the layout; use `dir="ltr"` only on the input element of numeric/email fields, with `rtl:` variants for padding and alignment.
- **Selected navigation item:** drawn exactly like a hovered one (same background, same color for icon and text); the Create item is a button that opens the popup, so it is "selected" while the popup is open.
- **Like:** the regular text color (filled when liked), never a separate accent color.
- **Selected state:** icons turn two-tone (`components/ui/nav-icons.tsx`: Compass, SquarePlus, Search, User, Palette, Accessibility, ShieldCheck, Globe): a soft body in the secondary tone (14% of the text color) with the outline and details in the primary tone. Add new selected icons through `TwoTone` so the set stays consistent.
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

- Pages that call `requireUser()` export `instant = false`: the development-only instant-navigation check renders without a session, so
  it would report the sign-in redirect as an error.
- Verify the session in the data layer / server actions on every read and write. The proxy (`proxy.ts`) is only for redirects:
  protection in the proxy alone can be bypassed.
- Validate every input with the module's Zod schema on the server, even if the client already did.
- Rate-limit auth, OTP, invitation ("coffee") and upload-signing endpoints.
- Uploads: presigned URLs with fixed size/type limits; never trust the client file name or MIME type.

## Testing

- `modules/` logic: unit tests (Vitest, `npm test`; the database tests run the real migrations on an in-memory embedded Postgres, `PGLITE_DIR=memory://`). Add Playwright for the main flows (join, onboarding, create proof) before the beta.
