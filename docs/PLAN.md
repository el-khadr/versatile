# Versatile — Delivery plan and status

Last updated: 1 December 2026. The milestones (M0–M6) are defined in `ROADMAP.md`; this document tracks the work between them:
what is done, what is next, and what is waiting on a decision. Sizes: **S** ≈ a few days, **M** ≈ a week.

## Status

| # | Workstream | Size | Depends on | Status |
|---|------------|------|------------|--------|
| 1 | Close M2 (email accounts) | S | — | Implemented on `feat/m2-auth`; merge to `main` pending |
| 2 | Polish pack | S | 1 | Done |
| 3 | Roles, likes and publisher type | M | 1 | Done |
| 4 | Verification badges (foundation) | S–M | 3 | Done (grey badge only in the UI) |
| 5 | Onboarding (M3) | M | 3, 4 | Done |
| 6 | Image uploads and publishing (M4) | L | 5 | Done for images (video is a later decision); needs the R2 account to run in production |
| 7 | Profiles, search and card management (M5) | L | 6 | Done |
| 8 | Parallel tracks: phone sign-in, staging deploy, legal review | — | decisions | Open |

## 1. Close M2

- Email + password with one-time codes, sessions verified in the data layer, rate limits (see `M2-SETUP.md`).
- To close: type-check, walk the whole flow (join with code, sign in, sign out, password recovery), push `feat/m2-auth`, open the PR.
- Done when the full flow works locally without errors.

## 2. Polish pack (done)

- **Logo:** adaptive by default (`#f5f5f5` in dark, `#171717` in light); the sidebar and auth screens follow it.
- **Text direction:** user-written text uses `dir="auto"`, so English content keeps its own direction and alignment inside the Arabic UI while interface elements stay start-aligned. Hostnames stay LTR.
- **Backgrounds:** link, text, audio and fallback slides use a flat, theme-aware gray; the dark scrim stays only under images and video.
- **Focus ring:** hidden for pointer input; keyboard focus keeps a visible ring (`focus-visible`).
- **Slide progress:** `slide-ring.tsx` draws one arc per proof (2–6), mirrored in RTL, with circular previous/next buttons on both sides and the mute button in the center for video. A single proof shows no ring.
- **Settings:** language is its own tab; appearance keeps the theme only. Planned for the language tab: content language, number format, date format, time zone.
- **Policies:** the privacy, terms and security rows are flat links that open in a new tab.

## 3. Roles, likes and publisher type (done)

- `profile.account_type` is `viewer` (default), `talent` or `business`. `CurrentUser` and the Zod schemas carry it; Settings shows it read-only.
- Cards show the publisher type under the name ("Talent" / "Business owner"); the handle lives in the profile.
- **Like:** viewers and talents. Unique per (user, card), count never shown, 100 per day, verified email required.
- **Coffee invitation:** business accounts only, on cards that accept it. Free and limited to 5 per day until its financial meaning is decided. No amounts, no wallet.
- Neither action is available on your own cards. The same policy (`modules/engagement/policy.ts`) drives the UI and the server, and the server rejects any request that breaks it, even when sent by hand.
- Tests cover three accounts (viewer, talent, business) against the real migrations.

## 4. Verification badges — foundation (done)

- Table `badge`: user, type (`identity`, `paid`, `hired`, `contributor`), status (`active`, `past`, `revoked`), evidence reference, granted and expiry dates. One active badge per type per user.
- `VerificationBadge` gives each type its own shape, a text name and a hint, so meaning never depends on color.
- Only the highest visible badge appears next to a name; the talent badge stays on the avatar.
- **Visible today:** the grey identity badge. Other types are stored but hidden (`VISIBLE_BADGE_TYPES`).
- Badges are never granted automatically: `npm run db:badge -- grant <email> identity`. No real identity verification yet.

## 5. Onboarding (M3) (done)

- Flow: choose type (viewer, talent, business) → basic information (name and handle) → field of work (talent) or organization details (business) → finish. A viewer finishes after the basic information.
- **Mandatory:** the type and the basic information cannot be skipped; only the last step (field or organization) can, and a skipped profile keeps those fields empty. Until the basic information is saved the header offers "Sign out" instead of "Skip".
- **Talent:** one primary field (required) and up to three secondary fields (optional) from the skill catalog. The catalog is fixed for now; fields that grow from registered talents are a later change (the data model already stores slugs, so it only needs a catalog source).
- **Business:** the organization name and the person's role in it: owner, or partner/representative acting for the organization. Stored as `organization_role` for later verification and delegation work.
- Starts right after email confirmation: signed-in pages send any account that has not finished (or skipped) onboarding to `/onboarding`; a finished account is sent away from it.
- Resumable: every answer is saved when you continue, and the stage is stored on the profile (`onboarding_stage`). Choosing a type restarts the path and clears answers that no longer apply. Nothing can be changed through onboarding once it is done.
- **Handle rules:** 3–30 characters, `a–z`, `0–9` and underscore, starts with a letter, case-insensitive, unique, and a list of reserved names (routes and platform words). Name: 2–50 characters. Organization: 2–80 characters. The same rules run in the form and on the server.
- Settings shows the type, fields, organization and role read-only. The profile page (M5) is where the handle will be shown.
- Screens follow the auth screens: same inputs with leading icons, a full-width primary button with the back button below it (same tap animation), formal Arabic copy.
- The optional first proof arrives with image publishing: see workstream 6.
- Files: `app/(flow)/onboarding`, `components/onboarding`, `modules/onboarding` (`rules.ts`, `service.ts`, `actions.ts`), messages.
- Tests: rules, plus all three account types end to end against the real migrations.

## 6. Image uploads and publishing (M4) (done for images)

- **Publishing:** talent accounts create cards in a popup opened from the Create item (built like the settings popup): 1–6 images, a headline, one of their fields, and whether they are open to a work chat. Images can be reordered and described (alt text); the card appears first in the feed.
- **Always starts empty:** the popup exists only while it is open, so a published card leaves nothing behind. Closing with work in progress asks before discarding it. Drafts are saved on the server: see workstream 7.
- **Upload pipeline:** presigned direct upload to Cloudflare R2 (exact type and size signed into the URL) → server validation → metadata removed, re-encoded as WebP in two sizes → published with the card. Details, limits and the Cloudflare setup are in `M4-SETUP.md`.
- **Ownership:** only the author can edit or delete a card, change image descriptions, add (up to six) or remove images (at least one stays). The server enforces it on every call; non-authors get "not found".
- **Cleanup:** unattached uploads are removed after 24 hours (`npm run storage:cleanup`, plus an R2 lifecycle rule).
- **Feed:** real cards come from the database, newest first with cursor paging; in development the bundled samples fill the rest (`DATA_SOURCE`). Your own cards offer delete instead of like or coffee.
- **Onboarding:** a talent who finishes onboarding with a field lands on the feed with the create popup open (`/explore?create=1`); closing it is skipping the optional first proof.
- **Open:** video in the first release or later (images ship now); the R2 account, bucket and CDN domain to be created by the owner following `M4-SETUP.md`.

## 7. Profiles, search and card management (M5) (done)

- **Public profile `/[handle]`:** opens for anyone, signed in or not (a signed-in visitor sees the app navigation, others a header with sign in and join). It shows the name, verification badge, `@handle`, type, fields (the primary one first), organization and role for business accounts, member-since, and the published work. A viewer account has a basic profile; business accounts show organization details and no work section. Only accounts that finished onboarding have a profile; a handle in capitals redirects to its lowercase form.
- **Share previews:** title, description, canonical address, Open Graph and Twitter cards, and a generated 1200×630 image (`/api/og/[handle]`) with the name, type, fields and handle, drawn in the app's own fonts. Arabic names are laid out right to left with correctly ordered words. Public data is cached per handle for a minute and cleared the moment the owner saves or deletes a card.
- **Search `/search` (signed in):** people (name, handle, organization; talent and business accounts) and work (headline), filtered by field with one tap; text is escaped so `%` and `_` are plain characters; drafts never appear. The Search item in the navigation is live.
- **Card management:** the author edits a card in the same popup used to create one: headline, field, coffee setting, image descriptions, reorder, add (up to six) and remove images (at least one stays). Edit and delete are on each of your cards on your profile.
- **Drafts:** "Save draft" keeps unfinished work (even without images or a headline, up to 10). Drafts are visible only to their author on their own profile; publishing one moves it to the top of the feed and counts toward the daily limit; a published card can not go back to a draft.
- **Invitations received:** your profile lists who invited you for a coffee (sender, organization and role, which card, when). The invitation is still free and limited; messaging and anything financial stay deferred.
- **One operation for saving:** `saveCard` creates or changes a card (as a draft or published) from the final list of images, so the server rules live in one place and are tested together; `deleteCard` removes the card and its files.
- **Not included:** profile photos (initials are shown), editing the name or handle after onboarding (the handle change policy is still open), and the handle-based sharing of a single card.

## 8. Parallel tracks (decisions needed)

- **Phone sign-in (M2b):** SMS or WhatsApp provider; register the sender ID now, it has the longest lead time.
- **Staging deploy:** Neon or Supabase, Resend and hosting, following `M2-SETUP.md`.
- **Legal review:** privacy policy, terms, identity-verification data; licenses and taxes before any payment.

## Deferred

- Paid coffee, tipping and wallet; the green badge.
- Contracts and the blue badge.
- Contributions and the gold badge.
- "Opportunity" cards for business accounts (after M3).
- Likes as a ranking signal.

## Excluded

- An internal wallet that holds user balances.
- One-dollar coffee (processing fees alone are about a tenth of it).
- Chaining badges into a strict sequence.
- The rainbow badge as drafted (ambiguous symbolism in the target market); the proposed alternative is gold or a gradient in the brand colors.

## Decisions

| # | Decision | Status |
|---|----------|--------|
| 1 | Meaning of paid coffee: refundable intro-call fee, support tip, or engagement deposit | Open |
| 2 | Talents can see the like button | Decided: yes (a talent is also a viewer) |
| 3 | `/privacy`, `/terms`, `/security`: temporary text pages now, or disable the links until M6 | Open |
| 6 | Handle rules (characters, length, reserved names) | Decided; the change policy (whether a handle can be changed later) is still open |
| 4 | Pricing: EGP with a USD equivalent for abroad, or USD only | Open (proposal: EGP + USD equivalent) |
| 5 | Local files shared for the polish pack | Done |

## Acceptance for every workstream

Type-check, lint and production build pass; `npm test` passes; the UI is reviewed in Arabic and English, light and dark, desktop and mobile; border radii stay on the approved scale (24 / 16 / 12 / 8 / 6 / 4 / 3 / 2).
