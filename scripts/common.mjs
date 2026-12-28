// Shared by the backup, restore and check scripts. Uses only the publishable key from .env.local.
import { createClient } from '@supabase/supabase-js';
import { AwsClient } from 'aws4fetch';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';

export const PRIVATE = 'indic3d-private-files';
export const PREVIEWS = 'indic3d-previews';
export const SPINS = 'indic3d-spins';

// Show the reason, not a stack trace.
process.on('uncaughtException', (error) => { console.error(error.message); process.exit(1); });

try {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
} catch { /* variables may be set in the shell instead */ }

export const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!supabaseUrl || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local');
  process.exit(1);
}
export const connect = () => createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });

function r2Target(key) {
  const { R2_ACCOUNT_ID, R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !(R2_ACCOUNT_ID || R2_ENDPOINT)) {
    throw new Error('R2 files are in use, but R2 credentials are not configured.');
  }
  if (key.split('/').some((part) => !part || part === '.' || part === '..')) throw new Error('Invalid R2 object key.');
  const endpoint = R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const client = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto',
  });
  const url = `${endpoint.replace(/\/$/, '')}/${R2_BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`;
  return { client, url };
}

export async function downloadR2(key) {
  const { client, url } = r2Target(key);
  const response = await client.fetch(url);
  if (!response.ok) throw new Error(`R2 download failed for ${key} (HTTP ${response.status}).`);
  return Buffer.from(await response.arrayBuffer());
}

export async function uploadR2(key, bytes, contentType) {
  const { client, url } = r2Target(key);
  const response = await client.fetch(url, { method: 'PUT', body: bytes, headers: { 'content-type': contentType } });
  if (!response.ok) throw new Error(`R2 restore failed for ${key} (HTTP ${response.status}).`);
}

function ask(question, secret) {
  let muted = false;
  const output = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk, enc); done(); } });
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); if (secret) process.stdout.write('\n'); resolve(answer); });
    muted = secret;
  });
}

export async function signInOwner(db) {
  const email = process.env.BACKUP_EMAIL || (await ask('Owner email: ', false));
  const password = process.env.BACKUP_PASSWORD || (await ask('Password: ', true));
  const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(`Sign-in failed: ${error.message}`);
  const { data: owner } = await db.rpc('is_owner');
  if (!owner) throw new Error('This account is not an owner. Only an owner can see everything.');
}

/** Every row of a table. Supabase returns at most 1,000 at a time.
 *  optional: a table that isn't created yet counts as empty. */
export async function all(db, table, columns, order, optional = false) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    let query = db.from(table).select(columns).range(from, from + 999);
    for (const column of order) query = query.order(column);
    const { data, error } = await query;
    if (error && optional && ['42P01', 'PGRST205'].includes(error.code)) return rows;
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}
