export const CATEGORIES = [
  ['Architecture', '#b4440f'],
  ['Environments', '#0b7565'],
  ['Objects & props', '#b82a52'],
  ['People & wearables', '#7336ad'],
  ['Animals & plants', '#2c7530'],
  ['Vehicles & machines', '#8f5600'],
  ['Surfaces & effects', '#1c2650'],
] as const;

export const TYPES = [
  ['3D model', '3D models'],
  ['Scan', 'Scans'],
  ['Material', 'Materials'],
  ['VFX footage', 'VFX footage'],
  ['HDRI', 'HDRIs'],
] as const;

export const BASE_COLOUR = '#2b49d6';
export const colour = (category: string) =>
  CATEGORIES.find(([name]) => name === category)?.[1] ?? BASE_COLOUR;

// The page takes the colour of the selected icon. VFX footage and HDRIs are types, not categories.
const TYPE_TINTS: Record<string, string> = { 'VFX footage': BASE_COLOUR, HDRI: '#0a6385' };
export const tint = (category: string, type: string) =>
  category ? colour(category) : TYPE_TINTS[type];

export type Asset = {
  id: number;
  slug: string;
  title: string;
  type: string;
  category: string;
  source: string;
  source_url: string;
  creator: string;
  description: string;
  keywords: string;
  note: string;
  is_free: boolean;
  licence: string;
  licence_url: string;
  reuse: Reuse;
  attribution: string;
  licence_checked_on: string | null;
  formats: string;
  file_size: string;
  texture_res: string;
  units: string;
  rigged: boolean | null;
  animated: boolean | null;
  image_alts: string[];
  images: string[];
  published: boolean;
  position: number;
};

/** The few fields a card and the search need. Thousands of these are sent to the browser. */
export type CardData = {
  id: number;
  slug: string;
  title: string;
  type: string;
  category: string;
  source: string;
  is_free: boolean;
  licence: string;
  linked: boolean;
  image: string;
  text: string;
};

export type Reuse = 'commercial' | 'noncommercial' | 'none' | 'unknown';

export const REUSE: Record<Reuse, string> = {
  commercial: 'Allowed',
  noncommercial: 'Not allowed',
  none: 'No reuse licence',
  unknown: 'Not confirmed',
};

export type Collection = { id: number; slug: string; title: string; description: string; assets: CardData[] };

export const isLicensed = (asset: Pick<Asset, 'reuse' | 'licence_checked_on'>) =>
  (asset.reuse === 'commercial' || asset.reuse === 'noncommercial') && Boolean(asset.licence_checked_on);

export const isPublicListing = (asset: Pick<Asset, 'images' | 'reuse' | 'licence_checked_on'>) =>
  isLicensed(asset) &&
  Array.isArray(asset.images) &&
  asset.images.some((image) => typeof image === 'string' && image.trim().length > 0);

export const yesNo = (value: boolean | null | undefined) =>
  value === true ? 'Yes' : value === false ? 'No' : 'Not stated';

export const checkedLabel = (date: string | null | undefined) =>
  date
    ? new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
      })
    : 'Not checked yet';

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export const altFor = (asset: Pick<Asset, 'title' | 'type' | 'image_alts'>, index: number) =>
  asset.image_alts?.[index]?.trim() || `Preview ${index + 1} of ${asset.title} (${asset.type})`;

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(1)} ${units[unit]}`;
}

export const toCard = (a: Pick<Asset, 'id' | 'slug' | 'title' | 'type' | 'category' | 'source' | 'source_url' | 'is_free' | 'licence' | 'images' | 'keywords' | 'description'>): CardData => ({
  id: a.id, slug: a.slug, title: a.title, type: a.type, category: a.category, source: a.source,
  is_free: a.is_free, licence: a.licence, linked: Boolean(a.source_url), image: a.images[0] ?? '',
  text: `${a.keywords} ${a.description}`.toLowerCase().slice(0, 240),
});

export const isVideo = (url: string) => /\.(webm|mp4)$/i.test(url.split('?')[0]);

export const sketchfabUid = (url: string) =>
  url.match(/^https?:\/\/(?:www\.)?sketchfab\.com\/.*?([0-9a-f]{32})/)?.[1];

export const slugify = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).replace(/-$/, '') || 'asset';

export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || 'http://localhost:3000').replace(/\/$/, '');

export const priceLabel = (a: { is_free: boolean; linked?: boolean; source_url?: string }) =>
  a.is_free ? 'Free' : (a.linked ?? Boolean(a.source_url)) ? 'Check price' : 'On request';
export const licenceLabel = (l: string) => (/^(see source|not set yet)?$/i.test(l) ? 'Check licence' : l);
