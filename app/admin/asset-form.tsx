'use client';
import { useActionState } from 'react';
import { CATEGORIES, TYPES, type Asset } from '@/lib/catalogue';
import { saveAsset } from './actions';

export function AssetForm({ asset }: { asset?: Asset }) {
  const [state, action, pending] = useActionState(saveAsset, { error: '', n: 0 });
  const saved: Record<string, string> = asset
    ? {
        ...Object.fromEntries(Object.entries(asset).map(([k, v]) => [k, String(v)])),
        images: asset.images.join('\n'),
        is_free: asset.is_free ? 'on' : '',
        published: asset.published ? 'on' : '',
      }
    : { published: 'on', category: CATEGORIES[0][0], type: TYPES[0][0], position: '1000' };
  const v = state.values ?? saved;

  const field = (name: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label>{label}<input name={name} defaultValue={v[name]} {...extra} /></label>
  );
  return (
    <form action={action} key={state.n} className="stack">
      {asset && <input type="hidden" name="id" value={asset.id} />}
      {field('title', 'Title', { required: true, maxLength: 200 })}
      {field('source_url', 'Source link', { type: 'url', required: true, placeholder: 'https://sketchfab.com/3d-models/…' })}
      {field('source', 'Source name (leave blank to use the site’s name)', { maxLength: 80 })}
      {field('creator', 'Creator (filled from Sketchfab for new listings if blank)')}
      <label>Category
        <select name="category" defaultValue={v.category}>{CATEGORIES.map(([c]) => <option key={c}>{c}</option>)}</select>
      </label>
      <label>Type
        <select name="type" defaultValue={v.type}>{TYPES.map(([t]) => <option key={t}>{t}</option>)}</select>
      </label>
      <label>Description<textarea name="description" rows={4} maxLength={4000} defaultValue={v.description} /></label>
      {field('keywords', 'Search keywords')}
      {field('note', 'Note shown under the description')}
      {field('licence', 'Licence', { placeholder: 'See source' })}
      {field('formats', 'File formats', { placeholder: 'See source' })}
      <label>Preview image links, one per line<textarea name="images" rows={3} defaultValue={v.images} /></label>
      {field('position', 'Order in “Featured” (lower comes first)', { type: 'number' })}
      <label className="check"><input type="checkbox" name="is_free" defaultChecked={v.is_free === 'on'} /> Free</label>
      <label className="check"><input type="checkbox" name="published" defaultChecked={v.published === 'on'} /> Show on the site</label>
      <p className="fine">Uploaded files are downloadable by visitors only when both options are enabled.</p>
      {state.error && <p role="alert">{state.error}</p>}
      <button className="p" disabled={pending}>{pending ? 'Saving…' : 'Save asset'}</button>
    </form>
  );
}
