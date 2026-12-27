# Indic3D: step 1, the catalogue

Your 46 listings in a database, with search and filters, one indexable page per asset,
a request form, and an admin page at `/admin`.

## Set up (once)

You need a free [Supabase](https://supabase.com) account, a GitHub account, a free
[Netlify](https://www.netlify.com) account, and Node 20.9 or newer.

### 1. Database
1. Create a Supabase project.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, run it.
3. Do the same with `supabase/seed.sql`. This loads your listings.

### 2. Your admin login
1. In Supabase, under **Authentication → Users**, add a user with your email and a strong
   password, and mark the email as confirmed.
2. In the SQL Editor run this, with your email:

       insert into public.admins (user_id)
       select id from auth.users where email = 'you@example.com';

3. Optional: turn off new sign-ups in the Authentication settings. Someone who signs up
   can't get into the admin either way.

### 3. Run it on your computer
1. Copy `.env.example` to `.env.local` and fill in your project URL and publishable (anon) key.
   Never put the secret / service-role key in this project; it isn't needed.
2. `npm install`, then `npm run dev`, then open http://localhost:3000.
3. Sign in at http://localhost:3000/admin and press **Fill creator and licence from Sketchfab**.

### 4. Put it online
1. Push this folder to a GitHub repository.
2. In Netlify, import that repository.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as environment
   variables, then deploy.
4. If you add your own domain, set `NEXT_PUBLIC_SITE_URL` to it and redeploy.
5. Submit `https://your-site/sitemap.xml` in Google Search Console.

### 5. Optional files in Supabase Storage
The Free plan includes 1 GB of file storage and 5 GB of egress, with a 50 MB maximum per file.
This is suitable for small tests, not large model archives or footage.
1. Run `supabase/private-files.sql` in the existing project's Supabase SQL Editor. It creates a
   private bucket where only admins can upload and delete. Files attached to an asset marked
   **Free** and **Show on the site** can be downloaded by visitors; paid or hidden files remain private.
2. No additional storage credentials or environment variables are needed; the feature uses
   the existing Supabase project.
3. External assets keep linking to their source. For uploaded free models, mark the asset Free
   and Show on the site, then attach files in its **Private files** section.

Free uploaded files use five-minute download links. Paid files remain admin-only; checkout and
customer purchase verification are not implemented. A signed link can be used by anyone who
receives it until it expires.

## Day to day
- **Add or edit an asset:** `/admin`. Changes show on the site straight away.
- **Attach private files:** save the asset, open its edit page, then upload in **Private files**.
- **Keep a paid upload private:** leave **Free** and **Show on the site** unchecked. Public
  visitors cannot see or download the file.
- **Hide without deleting:** untick "Show on the site".
- **Preview images:** paste `https://` image links, one per line. Use images you have the right
  to show; preview images are still linked externally rather than uploaded.
- **Requests:** `/admin/requests`. Nothing emails you, so look now and then.
- **Free and licence:** the Sketchfab button only fills blanks and ticks "Free". It does not
  untick it if a creator later turns downloads off, so check before relying on it.
- **Page addresses** come from the title when the asset is created and don't change after.

## Before you launch
- Open each listing's source once and check the creator credit and licence. Listings that
  aren't on Sketchfab need the creator typed in by hand.
- The request form collects email addresses, so publish a short privacy note.
- Supabase pauses free projects after a week of inactivity. If new saves or requests fail,
  check the Supabase dashboard.
- Netlify is suggested because Vercel's free Hobby plan is for non-commercial use only.
  Recheck both hosts' terms and limits, as they change.

## What has and hasn't been tested
Tested: the production build; the catalogue SQL and its permissions on a local PostgreSQL;
browser tests of search, filters, asset pages, the request form and the admin, against a
small stand-in for Supabase's API, with Sketchfab replies faked; private-file upload,
temporary download and deletion; anonymous free-file download (HTTP 200) and paid-asset
download denial (HTTP 404) against the existing Supabase project.

Not tested: a real Netlify deploy and the live Sketchfab API. Do one add, one request and one
sign-out after you deploy.

## Not in this step
Creator accounts, checkout, and customer purchase verification (later steps). Private file
uploads are an admin-only foundation; customer download access must wait for verified payments.
