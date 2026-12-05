# Versatile — MVP Roadmap

Delivery status and the work between milestones are tracked in `PLAN.md`.

Solo build, AI-assisted. Work in **vertical slices**: each milestone ships something that runs end to end.
Effort: **S** ≈ days, **M** ≈ 1–2 weeks, **L** ≈ 2–4 weeks (rough, solo).

## Definition of done (applies to every screen)

- Works in **ar (RTL)** and **en (LTR)**; logical CSS (`start`/`end`), `dir="ltr"` only for numeric/email fields.
- Works in **dark and light** themes and respects the accessibility settings (text size, reduced motion).
- Has a matching **skeleton** (`loading.tsx`) — flat blocks, pulse, same layout as the real page.
- Keyboard accessible; labels/aria in both languages (`messages/en.json`, `messages/ar.json`).
- Typechecks, lints, and has tests for its `modules/` logic.

## Milestones

| # | Milestone | Size | Depends on |
|---|-----------|------|-----------|
| M0 | Foundations and contracts | S | — |
| M1 | Showcase Card (UI on mock data) | M | M0 |
| M2 | Real identity and data | L | M0 |
| M3 | Onboarding | M | M1, M2 |
| M4 | Proof upload | L | M2 |
| M5 | Public profile and discovery | M | M1, M4 |
| M6 | Closed beta hardening | M | M5 |

M1 and M2 can overlap: M1 is UI work, M2 is backend work, both only share the M0 contracts.

### M0 — Foundations and contracts (S)
- Draft domain model: `User`, `Profile`, `Skill`, `Proof`, `ShowcaseCard`; roles `talent | business | viewer`.
- Decide proof kinds for the MVP (draft: `link`, `image`, `video`, `audio`, `update`).
- Data-access layer with a mock repository (`modules/*`, `lib/data`).
- Write down the conventions (`docs/ARCHITECTURE.md`); add `zod`.
- **Start in parallel:** pick the OTP provider and register the sender ID (long lead time).
- **Done when:** contracts compile, the mock repository returns cards, docs are merged.

### M1 — Showcase feed (M)
- `/explore` is a Reels-style vertical feed next to a side navigation (bottom bar on mobile, rail on md+, flips in RTL).
- A post is a Showcase Card: its proofs are horizontal slides (image, video, audio, link, update) under an overlay with owner, skill and headline, plus side actions.
- Only the post in view plays (muted autoplay, shared mute state, reduced motion respected); audio plays on tap; ArrowUp/ArrowDown move between posts.
- Feed skeleton mirroring the post geometry; empty and error states. `ShowcaseCard` (compact) stays for grids (profiles, search).
- Mock repository with sample media in `public/mock` (dev only).
- **Done when:** the feed works in ar/en, dark/light, mobile and desktop, with keyboard navigation.
- **Not in M1:** infinite loading (`nextCursor` is ready), real actions (coffee/save/share, M5), real uploads (M4).

### M2 — Real identity and data (L) — email path done, see docs/M2-SETUP.md
- Remaining: phone OTP provider (M2b), staging deploy.
- PostgreSQL + Drizzle schema and migrations; `DATA_SOURCE=db` switch in `lib/data`.
- Better Auth: email first, phone OTP behind a provider adapter; sessions verified in the data layer (the proxy only redirects).
- Wire join / sign in / forgot password to the backend; rate limits on every auth endpoint.
- **Done when:** register, sign in, sign out and password recovery work end to end on a staging deploy.

### M3 — Onboarding (M) — done, see docs/PLAN.md
- Steps: account type → basic information (mandatory) → field (primary and secondary) for talent, or organization and role for business. Resumable; only the last step is skippable.
- Persisted through server actions in `modules/onboarding`; the stage lives on the profile.
- The optional first proof moved to M4 (it needs proof creation).
- **Done when:** a new user finishes onboarding with a complete profile.

### M4 — Proof upload (L) — images done, see docs/PLAN.md and docs/M4-SETUP.md
- Cloudflare R2 bucket, presigned uploads, CORS, size/type limits, thumbnails, cleanup of orphaned uploads.
- Proof create/update/delete with ownership checks. Images first; video is a later decision.
- **Done when:** a user attaches image proofs to a skill and they show on the card.

### M5 — Public profile and discovery (M) — done, see docs/PLAN.md
- `/[handle]` server-rendered, with metadata and Open Graph image; explore with filters; "coffee" invitation (contact request, rate limited).
- **Done when:** a profile link opens for a logged-out visitor and previews well when shared.

### M6 — Closed beta hardening (M)
- Reporting and basic moderation, abuse limits, error monitoring, privacy-friendly analytics, backups.
- Legal pages (`/terms`, `/privacy`, `/security` are already linked in the footer), performance and accessibility pass.
- **Done when:** an invite-only beta can run without manual intervention.

## Open decisions

| Decision | Needed by | Notes |
|----------|-----------|-------|
| Proof kinds and limits | M0 | Drives schema, upload and card layout |
| How a proof is verified as real | M2 (schema) | Core promise of the platform; keep room for verification signals |
| OTP channel (SMS / WhatsApp + SMS fallback) and sender ID | M2 | Egyptian operators filter SMS; register early |
| Handle rules (charset, length, change policy) | M3 | Affects `/[handle]` routes |
| Skill types | M1 | Decided: a platform catalog of slugs (`modules/skills`), icon + translated name per slug, shown as a badge on the avatar. Catalog contents still to review |
| Database region and host | M2 | Nearest region to the main audience |
| Video support | after M4 | Likely a separate service |
