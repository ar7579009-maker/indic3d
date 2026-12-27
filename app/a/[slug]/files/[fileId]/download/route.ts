import { NextResponse } from 'next/server';
import { PRIVATE_FILES_BUCKET, PRIVATE_FILE_DOWNLOAD_TTL_SECONDS } from '@/lib/private-files';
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
    .select('id')
    .eq('slug', slug)
    .eq('published', true)
    .eq('is_free', true)
    .maybeSingle();
  if (assetError) return message(500, 'Could not verify this download.');
  if (!asset) return message(404, 'File not found.');

  const { data: file, error: fileError } = await db
    .from('asset_files')
    .select('object_key,file_name')
    .eq('id', id)
    .eq('asset_id', asset.id)
    .maybeSingle();
  if (fileError) return message(500, 'Could not load this file.');
  if (!file) return message(404, 'File not found.');

  const { data: signed, error: signError } = await db.storage
    .from(PRIVATE_FILES_BUCKET)
    .createSignedUrl(file.object_key, PRIVATE_FILE_DOWNLOAD_TTL_SECONDS, { download: file.file_name });
  if (signError) return message(500, 'Could not prepare this download.');

  return NextResponse.redirect(signed.signedUrl, {
    status: 302,
    headers: { 'Cache-Control': 'private, no-store, max-age=0' },
  });
}
