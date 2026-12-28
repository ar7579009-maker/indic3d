# Backup and recovery

Supabase database backups do not include Storage files. Run an owner-verified backup weekly and
before database changes:

    npm run backup

The script writes `backups/indic3d-<date-time>/` containing:

- `restore.sql` and `data.json`: catalogue, file records, requests, reports, collections, settings,
  search misses, contributor profiles/submissions, upload quota history, and team roles.
- `files/`: Supabase private files, R2 files, locally hosted preview images, and spin viewer files.
- `manifest.json`: row counts, file sizes, SHA-256 checksums, and any backup errors.

If any file cannot be read, the script leaves a `.incomplete` folder and exits with an error. Do not
restore or treat that folder as a valid backup. If R2 is in use, configure its credentials in the
environment before backing up. Keep a second copy on an encrypted drive or private cloud folder;
these backups contain request emails and private user uploads. Never commit them.

Not included: passwords, environment variables, Telegram alert credentials, application code, or
images hosted by third parties. Recreate user accounts with the same email addresses and new
passwords when restoring.

## Restore to a new Supabase project

1. Set up a fresh project and run the project's current database migrations in their documented
   order, including the base schema, roles, platform, details/collections, and spin storage. Do not
   run seed or sample asset imports.
2. Under **Authentication → Users**, create each team/contributor account using its original email.
   The generated `restore.sql` checks that all required email accounts exist before importing.
3. In the SQL Editor, run the backup folder's `restore.sql`. It restores the database records and
   deliberately keeps public uploads closed. For large backups, use `psql` with the new project's
   connection string.
4. Point `.env.local` at the new project. If files use R2, configure the destination R2 credentials
   and bucket too. Then run:

       npm run restore-files -- backups/indic3d-<date-time>

   This verifies each archived checksum, restores files without silently replacing different
   objects, verifies uploads, and repoints locally hosted preview URLs.
5. Test sign-in, a public download, a spin preview, and an owner page. Re-enter Telegram credentials
   and manually decide whether uploads should be reopened in **Admin → Settings**.

An untested backup is only a guess. Practise a restore into a spare project every three months.

## Check the site

    npm run check -- https://your-site

The checker opens catalogue pages, downloads public files, tests source and licence links, and
reports unchecked/old licences and images without descriptions. A third-party link that could not
be checked automatically needs manual review.
