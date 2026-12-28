# Indic3D

A catalogue of Indian 3D assets: search and filters, one page per asset, requests,
removal reports, contributor uploads with review, and an admin at `/admin`.
Built with Next.js, Supabase and Netlify.

## Update your live site (do these in order)

**1. Database.** In the Supabase SQL Editor, run all of `supabase/roles-and-visibility.sql`
(safe to repeat), then all of `supabase/platform.sql`. Do this before deploying.
If you ever run the first file again, run `platform.sql` again straight after.
Then run `supabase/details-and-collections.sql` and `supabase/spin-previews.sql` for verified
licence details, collections, and the 360° viewer storage.

**2. Server key.** In Netlify → Environment variables, add `SUPABASE_SECRET_KEY`
(Supabase → Project Settings → API keys → secret or `service_role` key). Mark it secret.
It bypasses all database rules, so never put it in code, in GitHub or in a `NEXT_PUBLIC_` variable.

**3. Google sign-in** (for contributors).
- Google Cloud Console → create an OAuth client of type *Web application*, with the redirect URI
  `https://YOUR-PROJECT.supabase.co/auth/v1/callback`. Publish the consent screen, or only test users can sign in.
- Supabase → Authentication → Providers → Google: enable it and paste the client ID and secret.
- Supabase → Authentication → URL Configuration: Site URL `https://indic3d.netlify.app`,
  and add the redirect URL `https://indic3d.netlify.app/auth/callback`.
- Allow new sign-ups, and keep **Confirm email** on.

**4. Deploy.** Push this folder to the GitHub repository Netlify builds from.

**5. Admin → Settings.**
- Add the grievance contact name and email (shown on the privacy, terms and report pages).
- Then tick **open uploads**. Uploads stay closed until you do.
- Telegram alerts: create a bot with @BotFather, send it one message, read your chat ID at
  `https://api.telegram.org/bot<TOKEN>/getUpdates`, save both, press **Send test**.
- Analytics: in Cloudflare → Web Analytics, add the site and paste its token.

**6. Cloudflare R2 (optional).** Create a bucket and an API token with read and write access to it,
then add `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET` in Netlify
and redeploy. Set this CORS policy on the bucket:

    [{"AllowedOrigins":["https://indic3d.netlify.app"],"AllowedMethods":["PUT"],
      "AllowedHeaders":["content-type","if-none-match"],"MaxAgeSeconds":3600}]

Existing files stay in Supabase; only new asset files go to R2. Preview images stay in Supabase.

## Day to day
- **Reports** (`/admin/reports`): removal and problem reports, with due times. Acknowledge within
  24 hours yourself; nothing is sent to the reporter automatically. "Move listing to draft" hides it.
- **Uploads** (`/admin/uploads`, owners): check files, licence and pictures, then approve or send back
  with a reason. Downloaded files are from strangers, so open them with care.
  Press **Remove leftover files** now and then.
- **360° views** (`/admin/edit/<id>`): use Blender with `tools/make_spin.py` to create one `.spin`
  file, then upload it. The site requests only the image ranges needed for the current view.
- **Searches** (`/admin/searches`): searches that found nothing, a list of what to add next.
- **Requests** (`/admin/requests`) and **Assets** (`/admin`) work as before. A file is downloadable
  only when it is **Public** and its asset is **Free** and **Live**.
- **Account deletion** requests arrive as privacy reports. In this order: delete their listings in
  `/admin`, delete the user in Supabase Authentication, then press **Remove leftover files**
  (it only takes files more than three hours old).
- Editors work on drafts. Owners publish, delete, review uploads and manage the team.

## New installation from nothing
1. Run `schema.sql`, `seed.sql`, `roles-and-visibility.sql`, `platform.sql`,
   `details-and-collections.sql`, and `spin-previews.sql` in that order.
2. Add yourself under Authentication → Users (email confirmed), then run:

       insert into public.admins (user_id, role)
       select id, 'owner' from auth.users where email = 'you@example.com';

3. Copy `.env.example` to `.env.local`, fill it in, `npm install`, `npm run dev`.

## Limits
- Uploads: 200 MB per contributor, 50 MB per file, 5 asset files and 4 images per upload.
- Supabase free plan: 1 GB of file storage and 5 GB of egress; free projects pause after a week idle.
- Uploaded files are checked for extension and size, not scanned for malware.
- Have a lawyer read `/privacy` and `/terms`. India's DPDP duties apply from 13 May 2027.

## Tested and not tested
Tested on local stand-ins: the SQL and its permissions on PostgreSQL, the production build,
and browser runs of sign-in, upload, review, reports, alerts and downloads.
Not tested: real Supabase, Google sign-in, R2, Telegram, `pg_net` and a Netlify deploy.
After deploying, try one request, one test alert and one full upload with a second Google account.
