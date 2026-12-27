import { notFound } from 'next/navigation';
import type { Asset } from '@/lib/catalogue';
import { requireAdmin } from '@/lib/supabase/server';
import { AssetFiles } from '../../asset-files';
import type { AssetFile } from '../../files-actions';
import { AssetForm } from '../../asset-form';
import { DeleteButton } from '../../delete-button';
import { AdminNav } from '../../nav';

export default async function EditAsset({ params }: { params: Promise<{ id: string }> }) {
  const db = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const { data } = await db.from('assets').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const { data: files, error } = await db
    .from('asset_files')
    .select('id,asset_id,object_key,file_name,content_type,size_bytes,created_at')
    .eq('asset_id', id)
    .order('created_at');
  const tableMissing = error?.code === 'PGRST205' || error?.code === '42P01';
  if (error && !tableMissing) throw new Error(`Could not load private files: ${error.message}`);
  return (
    <>
      <AdminNav />
      <h1>Edit asset</h1>
      <AssetForm asset={data as Asset} />
      <AssetFiles
        assetId={id}
        files={(files ?? []) as AssetFile[]}
        setupError={tableMissing ? 'Run supabase/private-files.sql in the Supabase SQL Editor to enable private files.' : undefined}
      />
      <DeleteButton id={id} />
    </>
  );
}
