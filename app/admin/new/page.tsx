import { requireAdmin } from '@/lib/supabase/server';
import { AssetForm } from '../asset-form';
import { AdminNav } from '../nav';

export default async function NewAsset() {
  await requireAdmin();
  return (
    <>
      <AdminNav />
      <h1>Add asset</h1>
      <AssetForm />
    </>
  );
}
