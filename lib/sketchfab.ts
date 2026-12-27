import { sketchfabUid } from './catalogue';

/** Ask Sketchfab who made a model and whether it can be downloaded. Returns null if it can't be checked. */
export async function lookupSketchfab(url: string) {
  const uid = sketchfabUid(url);
  if (!uid) return null;
  try {
    const res = await fetch(`https://api.sketchfab.com/v3/models/${uid}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const model = await res.json();
    return {
      downloadable: Boolean(model.isDownloadable),
      licence: String(model.license?.label ?? ''),
      creator: String(model.user?.displayName || model.user?.username || ''),
    };
  } catch {
    return null;
  }
}

type Fields = { creator: string; licence: string; is_free: boolean };

/** Fill in blanks from Sketchfab without overwriting anything typed by hand. */
export function mergeSketchfab(asset: Fields, found: NonNullable<Awaited<ReturnType<typeof lookupSketchfab>>>): Fields {
  return {
    creator: asset.creator || found.creator,
    is_free: asset.is_free || found.downloadable,
    licence: found.downloadable && found.licence && asset.licence === 'See source' ? found.licence : asset.licence,
  };
}
