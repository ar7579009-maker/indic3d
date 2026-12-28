import { NextResponse } from 'next/server';
import { isPublicListing } from '@/lib/catalogue';
import { downloadUrl } from '@/lib/files';
import { serverClient } from '@/lib/supabase/server';

type RouteContext = { params: Promise<{ fileId: string; slug: string }> };

function message(status: number, text: string) {
  return new NextResponse(text, {
    status,
    headers: { 'Cache-Control': 'private, no-store, max-age=0' },
  });
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { fileId, slug } = await params;
  const id = Number(fileId);
  if (!Number.isSafeInteger(id) || id < 1) return message(404, 'File not found.');

  const db = await serverClient();
  const { data: asset, error: assetError } = await db
    .from('assets')
    .select('id,images,reuse,licence_checked_on')
    .eq('slug', slug)
    .eq('published', true)
    .eq('is_free', true)
    .maybeSingle();
  if (assetError) return message(500, 'Could not verify this download.');
  if (!asset || !isPublicListing(asset)) return message(404, 'File not found.');

  const { data: file, error: fileError } = await db
    .from('asset_files')
    .select('*')
    .eq('id', id)
    .eq('asset_id', asset.id)
    .eq('is_public', true)
    .maybeSingle();
  if (fileError) return message(500, 'Could not load this file.');
  if (!file) return message(404, 'File not found.');

  let url: string;
  try {
    url = await downloadUrl(db, file);
  } catch {
    return message(500, 'Could not prepare this download.');
  }
  return NextResponse.redirect(url, {
    status: 302,
    headers: { 'Cache-Control': 'private, no-store, max-age=0' },
  });
}
