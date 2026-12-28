// npm run check -- https://your-site   Downloads every public file, opens every link and page, lists gaps.
import { all, connect, PRIVATE } from './common.mjs';

const site = (process.argv[2] ?? process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const db = connect(); // signed out, so it sees what a visitor sees
const assets = await all(db, 'assets', '*', ['id']);
const files = await all(db, 'asset_files', 'id,asset_id,file_name,size_bytes', ['id']);
const broken = [];
const unsure = [];

async function get(url, what) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000), headers: { 'user-agent': 'Mozilla/5.0 (Indic3D link check)' } });
    return res;
  } catch (error) {
    (error.name === 'TimeoutError' ? unsure : broken).push(`${what}: ${url} (${error.cause?.code ?? error.name})`);
    return null;
  }
}
async function pool(items, run) {
  const queue = [...items];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await run(queue.shift()); }));
}

// Pages
const slugs = new Map(assets.map((a) => [a.id, a.slug]));
const pages = ['/', '/collections', '/sitemap.xml', ...assets.map((a) => `/a/${a.slug}`)];
await pool(pages, async (p) => {
  const res = await get(site + p, 'page');
  if (res && !res.ok) broken.push(`page: ${site}${p} (HTTP ${res.status})`);
  await res?.arrayBuffer();
});

// Downloads, through the site, compared with the recorded size
let downloaded = 0;
await pool(files.filter((f) => slugs.has(f.asset_id)), async (f) => {
  const url = `${site}/a/${slugs.get(f.asset_id)}/files/${f.id}/download`;
  const res = await get(url, 'download');
  if (!res) return;
  const bytes = (await res.arrayBuffer()).byteLength;
  if (!res.ok) broken.push(`download: ${f.file_name} (HTTP ${res.status}) ${url}`);
  else if (bytes !== Number(f.size_bytes)) broken.push(`download: ${f.file_name} gave ${bytes} bytes, expected ${f.size_bytes}`);
  else downloaded++;
});

// Source links, licence links and preview pictures
const links = new Map();
for (const a of assets) {
  if (a.source_url) links.set(a.source_url, `source of ${a.title}`);
  if (a.licence_url) links.set(a.licence_url, 'licence link');
}
await pool(links, async ([url, what]) => {
  const res = await get(url, what);
  if (!res) return;
  if (res.status === 404 || res.status === 410) broken.push(`${what}: gone (HTTP ${res.status}) ${url}`);
  else if (!res.ok) unsure.push(`${what}: HTTP ${res.status}, open it yourself ${url}`);
  await res.arrayBuffer();
});
await pool(assets.flatMap((a) => a.images.map((url) => [url, a.title])), async ([url, title]) => {
  const res = await get(url, `picture of ${title}`);
  if (res && (!res.ok || !res.headers.get('content-type')?.startsWith('image/'))) broken.push(`picture of ${title}: HTTP ${res.status} ${url}`);
  await res?.arrayBuffer();
});

const list = (label, items) => { if (items.length) console.log(`\n${label} (${items.length})\n  ${items.join('\n  ')}`); };
const sixMonthsAgo = new Date(Date.now() - 183 * 86_400_000).toISOString().slice(0, 10);
list('Licence not checked', assets.filter((a) => !a.licence_checked_on).map((a) => a.title));
list('Licence checked over six months ago', assets.filter((a) => a.licence_checked_on && a.licence_checked_on < sixMonthsAgo).map((a) => a.title));
list('Pictures without a description', assets.filter((a) => a.images.some((_, i) => !a.image_alts?.[i])).map((a) => a.title));
list('Could not check automatically', unsure);
list('BROKEN', broken);
console.log(`\nChecked ${pages.length} pages, ${files.length} public downloads (${downloaded} good) and ${links.size} links. Problems: ${broken.length}.`);
process.exit(broken.length ? 1 : 0);
