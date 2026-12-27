'use client';
import { deleteAsset } from './actions';

export function DeleteButton({ id }: { id: number }) {
  return (
    <form action={deleteAsset} className="danger" onSubmit={(e) => { if (!confirm('Delete this asset for good?')) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button>Delete asset</button>
    </form>
  );
}
