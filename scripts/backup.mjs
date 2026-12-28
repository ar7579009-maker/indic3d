import { createHash } from 'node:crypto';
import path from 'node:path';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import {
  all, connect, downloadR2, PREVIEWS, PRIVATE, signInOwner, SPINS, supabaseUrl,
} from './common.mjs';
import { buildRestoreSql } from './restore-sql.mjs';

const db = connect();
await signInOwner(db);
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const target = path.resolve(`backups/indic3d-${stamp}`);
const work = `${target}.incomplete`;
const files = [];
const problems = [];
const savedKeys = new Set();

async function rpcRows(name) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.rpc(name).range(from, from + 999);
    if (error) throw new Error(`${name}: ${error.message}`);
    rows.push(...(data || []));
    if (!data || data.length < 1000) return rows;
  }
}

async function keep(storage, bucket, key, bytes, contentType, expectedSize) {
  if (expectedSize !== undefined && bytes.length !== Number(expectedSize)) {
    throw new Error(`Storage object size is ${bytes.length} bytes; database records ${expectedSize}.`);
  }
  const pieces = key.split('/');
  if (pieces.some((piece) => !piece || piece === '.' || piece === '..')) {
    throw new Error(`Unsafe storage key: ${key}`);
  }
  const identity = `${storage}/${bucket}/${key}`;
  if (savedKeys.has(identity)) return;
  const relative = path.join('files', storage, bucket, ...pieces);
  const destination = path.join(work, relative);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, bytes);
  files.push({
    storage, bucket, key, path: relative.replace(/\\/g, '/'),
    size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
    content_type: contentType || 'application/octet-stream',
  });
  savedKeys.add(identity);
}

async function saveSupabaseFile(bucket, key, contentType, expectedSize) {
  const { data, error } = await db.storage.from(bucket).download(key);
  if (error) throw new Error(`${bucket}/${key}: ${error.message}`);
  await keep('supabase', bucket, key, Buffer.from(await data.arrayBuffer()), contentType, expectedSize);
}

const tables = {
  assets: await all(db, 'assets', '*', ['id']),
  asset_files: await all(db, 'asset_files', '*', ['id']),
  asset_requests: await all(db, 'asset_requests', '*', ['id']),
  reports: await all(db, 'reports', '*', ['id']),
  collections: await all(db, 'collections', '*', ['id']),
  collection_items: await all(db, 'collection_items', '*', ['collection_id', 'position']),
  profiles: await all(db, 'profiles', '*', ['user_id']),
  submissions: await all(db, 'submissions', '*', ['id']),
  submission_files: await all(db, 'submission_files', '*', ['id']),
  site_settings: await all(db, 'site_settings', '*', ['id']),
  search_misses: await rpcRows('backup_search_misses'),
  upload_log: await rpcRows('backup_upload_log'),
};
const team = await rpcRows('list_team');
const users = await rpcRows('backup_users');
const userEmails = new Map(users.map((user) => [user.user_id, user.email]));

function withEmail(rows, label) {
  return rows.map(({ user_id, ...row }) => {
    const email = userEmails.get(user_id);
    if (!email) throw new Error(`${label} references a user omitted from the owner-only backup user list.`);
    return { ...row, email };
  });
}

tables.profiles = withEmail(tables.profiles, 'A contributor profile');
tables.submissions = withEmail(tables.submissions, 'A submission');
tables.upload_log = tables.upload_log.map(({ email, created_at }) => ({ email, created_at }));

await mkdir(path.dirname(work), { recursive: true });
await mkdir(work, { recursive: false });

for (const row of tables.asset_files) {
  try {
    if (row.storage === 'r2') {
      await keep('r2', PRIVATE, row.object_key, await downloadR2(row.object_key), row.content_type, row.size_bytes);
    } else {
      await saveSupabaseFile(PRIVATE, row.object_key, row.content_type, row.size_bytes);
    }
  } catch (error) {
    problems.push(`Asset file ${row.id}: ${error.message}`);
  }
}

for (const row of tables.submission_files) {
  try {
    if (row.storage === 'r2') {
      await keep('r2', PRIVATE, row.object_key, await downloadR2(row.object_key), row.content_type, row.size_bytes);
    } else {
      await saveSupabaseFile(PRIVATE, row.object_key, row.content_type, row.size_bytes);
    }
  } catch (error) {
    problems.push(`Submission file ${row.id}: ${error.message}`);
  }
}

for (const asset of tables.assets) {
  for (const image of asset.images || []) {
    try {
      const url = new URL(image);
      const marker = `/storage/v1/object/public/${PREVIEWS}/`;
      const at = url.pathname.indexOf(marker);
      if (url.origin !== new URL(supabaseUrl).origin || at < 0) continue;
      const key = decodeURIComponent(url.pathname.slice(at + marker.length));
      const { data, error } = await db.storage.from(PREVIEWS).download(key);
      if (error) throw new Error(error.message);
      const bytes = Buffer.from(await data.arrayBuffer());
      await keep('supabase', PREVIEWS, key, bytes, data.type || 'application/octet-stream');
    } catch (error) {
      problems.push(`Preview for asset ${asset.id}: ${error.message}`);
    }
  }
}

async function listStorage(bucket, prefix) {
  const entries = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`${bucket}/${prefix || '(root)'}: ${error.message}`);
    entries.push(...data);
    if (data.length < 1000) return entries;
  }
}

try {
  const root = await listStorage(SPINS, '');
  for (const folder of root.filter((entry) => entry.id === null)) {
    for (const entry of await listStorage(SPINS, folder.name)) {
      if (entry.id === null) continue;
      try {
        await saveSupabaseFile(SPINS, `${folder.name}/${entry.name}`, entry.metadata?.mimetype);
      } catch (error) {
        problems.push(`Spin file ${folder.name}/${entry.name}: ${error.message}`);
      }
    }
  }
} catch (error) {
  problems.push(`Spin storage listing: ${error.message}`);
}

await writeFile(path.join(work, 'data.json'), JSON.stringify({ tables, team }, null, 2));
await writeFile(path.join(work, 'restore.sql'), buildRestoreSql(tables, team));
const manifest = {
  format: 2,
  created_at: new Date().toISOString(),
  source_url: supabaseUrl,
  counts: Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.length])),
  team_members: team.length,
  files,
  problems,
};
await writeFile(path.join(work, 'manifest.json'), JSON.stringify(manifest, null, 2));

if (problems.length) {
  console.error(`Backup is incomplete; ${problems.length} file problem(s) recorded.`);
  for (const problem of problems) console.error(`- ${problem}`);
  console.error(`Partial data was kept at ${work}; it was not promoted as a valid backup.`);
  process.exitCode = 1;
} else {
  await rename(work, target);
  console.log(`Verified backup created: ${target}`);
  console.log(`${files.length} files; ${Object.values(manifest.counts).reduce((sum, count) => sum + count, 0)} database rows.`);
}
