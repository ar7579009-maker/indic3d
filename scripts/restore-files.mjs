// npm run restore-files -- backups/<folder>   Run after restore.sql, with .env.local pointing at the new project.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  all, connect, downloadR2, PREVIEWS, PRIVATE, signInOwner, SPINS, supabaseUrl, uploadR2,
} from './common.mjs';

const folder = process.argv[2];
if (!folder) {
  console.error('Give the backup folder, e.g. npm run restore-files -- backups/indic3d-<date-time>');
  process.exit(1);
}
const manifest = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8'));
if (manifest.format !== 2 || !Array.isArray(manifest.files) || manifest.problems?.length) {
  throw new Error('This is not a complete supported backup (expected manifest format 2).');
}
const db = connect();
await signInOwner(db);

let sent = 0;
let there = 0;
const problems = [];
const buckets = new Set([PRIVATE, PREVIEWS, SPINS]);

for (const file of manifest.files) {
  try {
    if (!buckets.has(file.bucket) || !['supabase', 'r2'].includes(file.storage)) {
      throw new Error('Unsupported storage provider or bucket.');
    }
    if (file.storage === 'r2' && file.bucket !== PRIVATE) throw new Error('R2 is only supported for private asset files.');
    const pieces = file.key.split('/');
    if (pieces.some((piece) => !piece || piece === '.' || piece === '..')) throw new Error('Unsafe storage key.');
    const savedPath = path.resolve(folder, 'files', file.storage, file.bucket, ...pieces);
    const root = path.resolve(folder) + path.sep;
    if (!savedPath.startsWith(root)) throw new Error('Backup file path escapes the backup folder.');
    const bytes = await readFile(savedPath);
    if (bytes.length !== file.size || createHash('sha256').update(bytes).digest('hex') !== file.sha256) {
      throw new Error('The saved copy is damaged or its size does not match the manifest.');
    }

    if (file.storage === 'r2') {
      await uploadR2(file.key, bytes, file.content_type);
      const restored = await downloadR2(file.key);
      if (restored.length !== file.size || createHash('sha256').update(restored).digest('hex') !== file.sha256) {
        throw new Error('R2 verification failed after upload.');
      }
      sent++;
      continue;
    }

    const { data: existing, error: existingError } = await db.storage.from(file.bucket).download(file.key);
    if (!existingError) {
      const current = Buffer.from(await existing.arrayBuffer());
      if (current.length !== bytes.length || createHash('sha256').update(current).digest('hex') !== file.sha256) {
        throw new Error('A different file already exists at this storage key.');
      }
      there++;
      continue;
    }
    if (!/not found|does not exist/i.test(existingError.message) && String(existingError.statusCode) !== '404') {
      throw new Error(existingError.message);
    }
    const { error } = await db.storage.from(file.bucket).upload(file.key, bytes, {
      contentType: file.content_type, upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data: restored, error: verifyError } = await db.storage.from(file.bucket).download(file.key);
    if (verifyError) throw new Error(`Uploaded file could not be verified: ${verifyError.message}`);
    const restoredBytes = Buffer.from(await restored.arrayBuffer());
    if (restoredBytes.length !== file.size || createHash('sha256').update(restoredBytes).digest('hex') !== file.sha256) {
      throw new Error('Uploaded file differs from the backup copy.');
    }
    sent++;
  } catch (error) {
    problems.push(`${file.bucket}/${file.key}: ${error.message}`);
  }
}

const from = `${manifest.source_url}/storage/v1/object/public/${PREVIEWS}/`;
const to = `${supabaseUrl}/storage/v1/object/public/${PREVIEWS}/`;
let moved = 0;
if (from !== to) {
  for (const asset of await all(db, 'assets', 'id,images', ['id'])) {
    if (!asset.images.some((url) => url.startsWith(from))) continue;
    const images = asset.images.map((url) => (url.startsWith(from) ? to + url.slice(from.length) : url));
    const { error } = await db.from('assets').update({ images }).eq('id', asset.id);
    if (error) problems.push(`Asset ${asset.id} preview URLs: ${error.message}`);
    else moved++;
  }
}

console.log(`${sent} files uploaded, ${there} already matched, ${moved} listings repointed.`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
