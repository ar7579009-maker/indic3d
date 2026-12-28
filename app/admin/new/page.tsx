import { isOwner, requireAdmin } from '@/lib/supabase/server';
import { AssetForm } from '../asset-form';
import { AdminNav } from '../nav';

export default async function NewAsset() {
  const db = await requireAdmin();
  return (
    <>
      <AdminNav />
      <h1>Add asset</h1>
      <AssetForm owner={await isOwner(db)} />
    </>
  );
}
