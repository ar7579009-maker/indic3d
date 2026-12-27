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
  formats: string;
  images: string[];
  published: boolean;
  position: number;
};

export const sketchfabUid = (url: string) =>
  url.match(/^https?:\/\/(?:www\.)?sketchfab\.com\/.*?([0-9a-f]{32})/)?.[1];

export const slugify = (title: string) =>
  title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).replace(/-$/, '') || 'asset';

export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || 'http://localhost:3000').replace(/\/$/, '');
