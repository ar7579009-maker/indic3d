// Load the listings in data/ into the assets table. Signs in as an owner, so database rules still apply.
//   npm run import                    add everything (existing page addresses are left alone)
//   npm run import -- --dry-run       count only, sends nothing
//   npm run import -- --draft         add everything as drafts
//   npm run import -- --skip=Mint     leave out a source (comma-separated)
//   npm run import -- --remove        delete the listings named in data/ again
import { createClient } from '@supabase/supabase-js';
import nextEnv from '@next/env';
import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { gunzipSync } from 'node:zlib';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const unknown = args.filter((a) => !['--dry-run', '--draft', '--remove'].includes(a) && !a.startsWith('--skip='));
if (unknown.length) throw new Error(`Unknown option: ${unknown.join(' ')}`);
const skip = new Set((args.find((a) => a.startsWith('--skip='))?.slice(7) ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));

const checkedOn = '2026-12-28';
const cc0 = (licenceUrl) => ({
  licence: 'CC0 1.0 Universal',
  licence_url: licenceUrl,
  reuse: 'commercial',
  licence_checked_on: checkedOn,
  attribution: 'No credit is required under CC0. Crediting the creator and source is appreciated.',
});
const sourceLicences = new Map([
  ['ambientcg', cc0('https://docs.ambientcg.com/license/')],
  ['poly haven', cc0('https://polyhaven.com/license')],
  ['unity labs', cc0('https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks')],
  ['jangafx', cc0('https://jangafx.com/software/embergen/download/free-vdb-animations')],
  ['mint', cc0('https://github.com/mintdotgg/free-3d-models/blob/main/LICENSE')],
]);

const rows = ['data/assets.jsonl.gz', 'data/footage.jsonl']
  .filter((file) => existsSync(file))
  .flatMap((file) => {
    const raw = readFileSync(file);
    return (file.endsWith('.gz') ? gunzipSync(raw) : raw).toString('utf8').split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line));
  })
  .filter((row) => !skip.has(row.source.toLowerCase()))
  .map((row) => ({
    ...row,
    // Poly Haven distinguishes CC0 asset files from some site example renders.
    // Leave those remote previews out until their separate reuse rights are checked.
    ...(String(row.source).toLowerCase() === 'poly haven' ? { images: [] } : {}),
    ...(sourceLicences.get(String(row.source).toLowerCase()) ?? {
      reuse: row.reuse ?? 'unknown',
      licence_url: row.licence_url ?? '',
      attribution: row.attribution ?? '',
      licence_checked_on: row.licence_checked_on ?? null,
    }),
    published: has('--draft') ? false : (row.published ?? true),
  }));

const bySource = {};
for (const row of rows) {
  const key = `${row.source} — ${row.reuse === 'unknown' ? 'licence needs review' : row.licence}`;
  bySource[key] = (bySource[key] ?? 0) + 1;
}
console.table(bySource);
console.log(`${rows.length} listings`);
const polyHavenWithoutPreviews = rows.filter((row) => row.source.toLowerCase() === 'poly haven').length;
if (polyHavenWithoutPreviews) {
  console.log(`${polyHavenWithoutPreviews} Poly Haven listings will omit site-rendered previews until their separate reuse rights are checked.`);
}
const unchecked = rows.filter((row) => row.reuse === 'unknown').length;
if (unchecked) console.warn(`${unchecked} listings have no verified reuse licence and should remain drafts until checked.`);
if (has('--dry-run')) process.exit(0);

function ask(question, hidden = false) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer.trim()); });
    if (hidden) rl._writeToOutput = () => {};
  });
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Fill in .env.local first (see .env.example).');
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const email = process.env.ADMIN_EMAIL || (await ask('Owner email: '));
const password = process.env.ADMIN_PASSWORD || (await ask('Password (hidden): ', true));
const { error: signInError } = await db.auth.signInWithPassword({ email, password });
if (signInError) throw new Error(`Sign-in failed: ${signInError.message}`);

if (has('--remove')) {
  let removed = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const { data, error } = await db.from('assets').delete().in('slug', rows.slice(i, i + 100).map((r) => r.slug)).select('id');
    if (error) throw new Error(`Stopped after removing ${removed}: ${error.message}`);
    removed += data.length;
    process.stdout.write(`\rRemoved ${removed}`);
  }
} else {
  let added = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { data, error } = await db.from('assets')
      .upsert(rows.slice(i, i + 500), { onConflict: 'slug', ignoreDuplicates: true }).select('id');
    if (error) throw new Error(`Stopped after adding ${added}: ${error.message}`);
    added += data.length;
    process.stdout.write(`\rAdded ${added}, checked ${Math.min(i + 500, rows.length)} of ${rows.length}`);
  }
}
await db.auth.signOut();
console.log('\nDone. To refresh the site now, open any asset in /admin and press Save.');
