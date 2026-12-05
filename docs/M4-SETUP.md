# Image uploads and storage (M4)

Talent accounts publish cards made of images. Files live in **Cloudflare R2** behind a CDN; in development they live on disk, so nothing
needs to be configured to try it.

## How an upload works

1. The browser asks the server for an upload (`requestUploadAction`): the server checks the account (verified talent, onboarding done),
   the type (JPG, PNG, WebP), the size (10 MB at most) and the limits, then returns a **presigned PUT URL** that accepts exactly that type
   and exactly that many bytes, for 10 minutes.
2. The browser sends the file **straight to R2** (the app server never carries the bytes) and shows progress.
3. The browser calls `finalizeUploadAction`. The server reads what actually arrived, decodes it for real (a file that only pretends to be
   an image is refused), applies its orientation, **removes all metadata** (location, camera, author), and re-encodes it as WebP in two
   sizes: `images/<user>/<id>.webp` (up to 1600 px) and `images/<user>/<id>_thumb.webp` (up to 480 px). The raw file is deleted.
4. The browser saves the card (`saveCardAction`, as a draft or published) with the finished uploads; the server checks that each upload is yours and ready.

Images are served with `Cache-Control: public, max-age=31536000, immutable`: a key never changes its content, so the CDN can keep it forever.

| Limit | Value |
|-------|-------|
| Types | JPG, PNG, WebP (no GIF, SVG, animated images) |
| Upload size | 10 MB |
| Image size | at least 300 px on the short side, at most 40 megapixels |
| Images per card | 1 to 6 |
| Uploads | 40 per hour, 12 unattached at a time |
| Cards | 10 per day, 100 per account |
| Headline / image description | 140 / 200 characters |

Unattached uploads (an abandoned form, a failed session) are removed after 24 hours: run `npm run storage:cleanup` once a day (a Cloudflare
Cron Trigger, a GitHub Action or any scheduler).

## Cloudflare R2 setup (production and staging)

1. **Create the bucket** — Cloudflare dashboard → R2 → Create bucket, for example `versatile-media`.
2. **Public access through your domain (the CDN)** — bucket → Settings → Custom Domains → add `media.<your-domain>`. Serve images only through
   this domain (the `r2.dev` address is for testing; it is rate limited and has no CDN features).
3. **Block raw uploads on that domain** — raw files (`uploads/`) are private until processed. Add a WAF custom rule on the zone:
   *URI Path starts with `/uploads/` → Block*. Only `/images/` is meant to be public.
4. **API token** — R2 → Manage API tokens → Create API token → permission **Object Read & Write**, applied to this bucket only. Copy the
   Access Key ID, the Secret Access Key and your Account ID (shown on the R2 overview page).
5. **CORS** — bucket → Settings → CORS policy, so browsers can upload directly:

   ```json
   [
     {
       "AllowedOrigins": ["https://app.<your-domain>"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["content-type", "content-length"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Use your real app origin (add `http://localhost:3000` only on a staging bucket you test locally against).
6. **Lifecycle rule** — bucket → Settings → Object lifecycle rules → delete objects with prefix `uploads/` after 1 day (a second safety net
   next to `npm run storage:cleanup`), and abort incomplete multipart uploads after 1 day.
7. **Environment variables**

   | Variable | Value |
   |----------|-------|
   | `R2_ACCOUNT_ID` | your Cloudflare account ID |
   | `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | from the API token |
   | `R2_BUCKET` | the bucket name |
   | `NEXT_PUBLIC_MEDIA_BASE_URL` | `https://media.<your-domain>` (read at build time: set it before building) |
   | `DATA_SOURCE` | leave unset (production uses the database); `mock` or `both` only for demos |

   In production all five storage variables are required; the app refuses to start without them.

## Development

With the `R2_*` variables empty, uploads go to `.data/storage` (`STORAGE_DIR` to change it) through two development-only routes that mirror
the R2 flow: `PUT /api/storage/upload?token=…` (a signed, expiring token) and `GET /api/storage/files/images/…` (only processed images;
raw uploads are never served). `.data` is git-ignored development data.

In development `DATA_SOURCE` defaults to `both`: real cards first, then the bundled sample cards. Set `DATA_SOURCE=db` to see only real ones.

## Operating notes

- **Costs:** R2 has no egress fees; you pay for storage and operations. Only processed images (at most a few hundred KB each) are kept.
- **Deleting a card** removes its proofs, its uploads and both stored files.
- **Video** is a later decision; the proof model and the upload pipeline are built so a video kind can be added next to images.
