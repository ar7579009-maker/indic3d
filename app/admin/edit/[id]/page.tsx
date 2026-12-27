import { notFound } from 'next/navigation';
import type { Asset } from '@/lib/catalogue';
import { requireAdmin } from '@/lib/supabase/server';
import { AssetForm } from '../../asset-form';
import { DeleteButton } from '../../delete-button';
import { AdminNav } from '../../nav';

export default async function EditAsset({ params }: { params: Promise<{ id: string }> }) {
  const db = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const { data } = await db.from('assets').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  return (
    <>
      <AdminNav />
      <h1>Edit asset</h1>
      <AssetForm asset={data as Asset} />
      <DeleteButton id={id} />
    </>
  );
}
