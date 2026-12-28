// Find video from India on Wikimedia Commons with a reusable licence and write data/footage.jsonl.
// They import as drafts: check them, delete bad lines from the file, then run `npm run import`.
import { mkdirSync, writeFileSync } from 'node:fs';

const API = process.env.COMMONS_API || 'https://commons.wikimedia.org/w/api.php';
const AGENT = 'Indic3D-footage/1.0 (https://indic3d.netlify.app)';
const SEARCHES = [
  'monsoon India', 'rain India', 'traffic India', 'street India', 'crowd India', 'market India', 'bazaar India',
  'Varanasi ghat', 'temple India', 'village India', 'farm India', 'auto rickshaw India', 'Indian Railways station',
  'festival India', 'Holi India', 'Diwali India', 'waterfall India', 'river India', 'Himalaya clouds', 'Ladakh', 'Rajasthan desert',
  'Kerala backwaters', 'beach India', 'fire India', 'smoke India', 'cow India', 'elephant India', 'peacock India', 'Mumbai', 'Delhi',
];
const LICENCE = /^(cc0|public domain|pd\b|cc by(-sa)? \d)/i;
const SKIP = /wiki|interview|conference|lecture|speech|tutorial|talk\b|workshop|meetup|webinar|how to|pronunciation|lingua libre|song|anthem|news|summit|press|minister|election|protest|accident|funeral/i;

const plain = (value = '') => String(value).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
const category = (text) =>
  /temple|fort|palace|mosque|ghat/i.test(text) ? 'Architecture' :
  /cow|elephant|peacock|bird|monkey|cattle|flower|tree/i.test(text) ? 'Animals & plants' :
  /traffic|rickshaw|train|railway|bus\b|boat/i.test(text) ? 'Vehicles & machines' :
  /dance|crowd|people|festival|holi\b/i.test(text) ? 'People & wearables' :
  /fire|smoke|water splash|spark/i.test(text) ? 'Surfaces & effects' : 'Environments';

async function search(term, offset) {
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrsearch: `filetype:video ${term}`,
    gsrnamespace: '6', gsrlimit: '50', gsroffset: String(offset), prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata', iiurlwidth: '640',
  });
  const res = await fetch(url, { headers: { 'User-Agent': AGENT } });
  if (!res.ok) throw new Error(`Wikimedia Commons answered ${res.status}`);
  return res.json();
}

const found = new Map();
for (const term of SEARCHES) {
  let offset = 0;
  for (let page = 0; page < 3 && offset !== undefined; page++) {
    const body = await search(term, offset);
    for (const item of body.query?.pages ?? []) {
      const info = item.imageinfo?.[0];
      const meta = info?.extmetadata ?? {};
      const licence = plain(meta.LicenseShortName?.value);
      const title = item.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' ').trim();
      const description = plain(meta.ImageDescription?.value);
      if (!info?.thumburl || !LICENCE.test(licence) || SKIP.test(`${title} ${description}`)) continue;
      if (info.width < 1280 && info.height < 1280) continue; // below HD is little use as a plate
      if (info.duration > 600) continue;
      const share = /by-sa/i.test(licence) ? ' Share what you make with it under the same licence.' : '';
      const credit = /^cc by/i.test(licence) ? ' Credit the creator.' : '';
      const reuse = /^cc0|^public domain|^pd\b|^cc by/i.test(licence) ? 'commercial' : 'unknown';
      const attribution = reuse === 'commercial' && /^cc by/i.test(licence)
        ? `Credit required: ${plain(meta.Artist?.value) || 'creator not stated'}, ${licence}, ${info.descriptionurl}.${share}`
        : 'No credit required under this public-domain licence.';
      found.set(item.pageid, {
        slug: `${slugify(title) || 'clip'}-wc${item.pageid}`,
        title: title.slice(0, 200), type: 'VFX footage', category: category(`${title} ${term}`),
        source: 'Wikimedia Commons', source_url: info.descriptionurl,
        creator: plain(meta.Artist?.value).slice(0, 120),
        description: description.slice(0, 600),
        keywords: `${term} footage video plate`.toLowerCase(),
        note: `Check for recognisable people and brands before commercial use.${credit}${share}`,
        is_free: true,
        licence: meta.LicenseUrl?.value ? `${licence} (${meta.LicenseUrl.value})` : licence,
        licence_url: plain(meta.LicenseUrl?.value),
        reuse,
        licence_checked_on: new Date().toISOString().slice(0, 10),
        attribution,
        formats: `${String(info.mime).split('/')[1]?.toUpperCase() ?? 'Video'}, ${info.width}×${info.height}${info.duration ? `, ${Math.round(info.duration)} s` : ''}`,
        images: [info.thumburl], published: false, position: 900,
      });
    }
    offset = body.continue?.gsroffset;
    await new Promise((resolve) => setTimeout(resolve, 500)); // be polite to Commons
  }
  console.log(`${term}: ${found.size} clips so far`);
}
mkdirSync('data', { recursive: true });
writeFileSync('data/footage.jsonl', [...found.values()].map((row) => JSON.stringify(row)).join('\n') + '\n');
console.log(`Wrote ${found.size} clips to data/footage.jsonl`);
