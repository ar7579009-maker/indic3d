import { sketchfabUid, type Asset, type Reuse } from './catalogue';

const CC = 'https://creativecommons.org/licenses/';

// Sketchfab's licence names, with the version it publishes under.
const LICENCES: Record<string, { name: string; url: string; reuse: Reuse; limit: string }> = {
  'CC Attribution': { name: 'CC BY 4.0', url: `${CC}by/4.0/`, reuse: 'commercial', limit: '' },
  'CC Attribution-ShareAlike': { name: 'CC BY-SA 4.0', url: `${CC}by-sa/4.0/`, reuse: 'commercial', limit: ' Share changes under the same licence.' },
  'CC Attribution-NoDerivs': { name: 'CC BY-ND 4.0', url: `${CC}by-nd/4.0/`, reuse: 'commercial', limit: ' Don\'t share modified versions.' },
  'CC Attribution-NonCommercial': { name: 'CC BY-NC 4.0', url: `${CC}by-nc/4.0/`, reuse: 'noncommercial', limit: ' Non-commercial use only.' },
  'CC Attribution-NonCommercial-ShareAlike': { name: 'CC BY-NC-SA 4.0', url: `${CC}by-nc-sa/4.0/`, reuse: 'noncommercial', limit: ' Non-commercial use only. Share changes under the same licence.' },
  'CC Attribution-NonCommercial-NoDerivs': { name: 'CC BY-NC-ND 4.0', url: `${CC}by-nc-nd/4.0/`, reuse: 'noncommercial', limit: ' Non-commercial use only. Don\'t share modified versions.' },
  'CC0 Public Domain': { name: 'CC0 1.0 Public Domain', url: 'https://creativecommons.org/publicdomain/zero/1.0/', reuse: 'commercial', limit: '' },
};

type Model = {
  name?: unknown;
  isDownloadable?: unknown;
  animationCount?: unknown;
  license?: { label?: unknown } | null;
  user?: { displayName?: unknown; username?: unknown } | null;
};

export function readSketchfab(model: Model) {
  return {
    title: String(model.name ?? ''),
    downloadable: Boolean(model.isDownloadable),
    licence: String(model.license?.label ?? ''),
    creator: String(model.user?.displayName || model.user?.username || ''),
    animated: typeof model.animationCount === 'number' ? model.animationCount > 0 : null,
  };
}

type Found = ReturnType<typeof readSketchfab>;

/** Ask Sketchfab about a model. Returns null if it can't be checked. */
export async function lookupSketchfab(url: string) {
  const uid = sketchfabUid(url);
  if (!uid) return null;
  try {
    const res = await fetch(`https://api.sketchfab.com/v3/models/${uid}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return readSketchfab(await res.json());
  } catch {
    return null;
  }
}

function describe(found: Found) {
  if (Object.hasOwn(LICENCES, found.licence)) return LICENCES[found.licence];
  if (!found.downloadable && !found.licence) return { name: 'No reuse licence', url: '', reuse: 'none' as const, limit: '' };
  if (!found.downloadable && found.licence === 'Standard') {
    return { name: 'Sketchfab Standard (store closed)', url: 'https://sketchfab.com/licenses', reuse: 'none' as const, limit: '' };
  }
  return { name: found.licence || 'See source', url: '', reuse: 'unknown' as const, limit: '' };
}

function credit(found: Found, title: string, url: string) {
  const licence = describe(found);
  if (found.licence === 'CC0 Public Domain') return 'No credit required. Naming the creator is still good practice.';
  if (licence.reuse === 'none') return 'No reuse licence. Get written permission from the creator first.';
  return `Credit required: "${found.title || title}" by ${found.creator}, ${licence.name}, ${url}. Say if you made changes.${licence.limit}`;
}

export type Fields = Pick<Asset,
  'title' | 'source_url' | 'creator' | 'licence' | 'licence_url' | 'reuse' | 'attribution' |
  'licence_checked_on' | 'formats' | 'animated' | 'is_free'>;

/** filled: was blank. confirmed: matches what's stored. differs: check by hand. unclear: licence not recognised. */
export type Outcome = 'filled' | 'confirmed' | 'differs' | 'unclear';

/** Fill blanks from Sketchfab without overwriting anything typed by hand. */
export function mergeSketchfab(asset: Readonly<Fields>, found: Found, today: string): { fields: Fields; outcome: Outcome } {
  const fields: Fields = {
    ...asset,
    creator: asset.creator || found.creator,
    is_free: asset.is_free || found.downloadable,
    formats: found.downloadable && asset.formats === 'See source' ? 'glTF, USDZ (Sketchfab download)' : asset.formats,
    animated: asset.animated ?? found.animated,
  };
  const licence = describe(found);
  const blank = asset.licence === 'See source';

  if (licence.reuse === 'unknown') {
    if (blank) fields.licence = licence.name;
    return { fields, outcome: 'unclear' };
  }
  const same = [licence.name, found.licence].some((n) => n && n.toLowerCase() === asset.licence.trim().toLowerCase());
  if (!blank && !same) return { fields, outcome: 'differs' };

  if (blank) fields.licence = licence.name;
  fields.licence_url ||= licence.url;
  if (fields.reuse === 'unknown') fields.reuse = licence.reuse;
  fields.attribution ||= credit(found, asset.title, asset.source_url);
  fields.licence_checked_on = today;
  return { fields, outcome: blank ? 'filled' : 'confirmed' };
}
