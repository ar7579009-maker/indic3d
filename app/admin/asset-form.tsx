'use client';
import { useActionState, useRef, useState } from 'react';
import { CATEGORIES, REUSE, today, TYPES, type Asset } from '@/lib/catalogue';
import { MAX_PREVIEW_BYTES, PREVIEW_BUCKET } from '@/lib/private-files';
import { browserClient } from '@/lib/supabase/client';
import { saveAsset } from './actions';

export function AssetForm({ asset, owner }: { asset?: Asset; owner: boolean }) {
  const locked = !owner && Boolean(asset?.published);
  const box = useRef<HTMLTextAreaElement>(null);
  const checkedOn = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState('');

  async function addImages(files: FileList) {
    const bucket = browserClient().storage.from(PREVIEW_BUCKET);
    setUploading(true);
    const problems: string[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_PREVIEW_BYTES) { problems.push(`${file.name} is over 5 MB.`); continue; }
      setNote(`Uploading ${file.name}…`);
      const key = `${crypto.randomUUID()}.${file.type.split('/')[1]}`;
      const { error } = await bucket.upload(key, file, { contentType: file.type });
      if (error) { problems.push(`${file.name}: ${error.message}`); continue; }
      const url = bucket.getPublicUrl(key).data.publicUrl;
      if (box.current) box.current.value = [box.current.value.trim(), url].filter(Boolean).join('\n');
    }
    setNote(problems.join(' ') || 'Images added. Save the asset to keep them.');
    setUploading(false);
  }
  const [state, action, pending] = useActionState(saveAsset, { error: '', n: 0 });
  const saved: Record<string, string> = asset
    ? {
        ...Object.fromEntries(Object.entries(asset).map(([k, v]) => [k, String(v ?? '')])),
        images: asset.images.join('\n'),
        image_alts: (asset.image_alts ?? []).join('\n'),
        rigged: asset.rigged == null ? '' : asset.rigged ? 'yes' : 'no',
        animated: asset.animated == null ? '' : asset.animated ? 'yes' : 'no',
        is_free: asset.is_free ? 'on' : '',
        published: asset.published ? 'on' : '',
      }
    : { category: CATEGORIES[0][0], type: TYPES[0][0], position: '1000' };
  const v = state.values ?? saved;

  const field = (name: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label>{label}<input name={name} defaultValue={v[name]} {...extra} /></label>
  );
  const yesNoField = (name: string, label: string) => (
    <label>{label}
      <select name={name} defaultValue={v[name] ?? ''}>
        <option value="">Not stated</option><option value="yes">Yes</option><option value="no">No</option>
      </select>
    </label>
  );
  return (
    <form action={action} key={state.n} className="stack">
      {asset && <input type="hidden" name="id" value={asset.id} />}
      {field('title', 'Title', { required: true, maxLength: 200 })}
      {field('source_url', 'Source link (leave empty for an Indic3D original)', { type: 'url', placeholder: 'https://sketchfab.com/3d-models/…' })}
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
      <fieldset>
        <legend>Licence and credit</legend>
        {field('licence', 'Licence, as the source names it', { placeholder: 'See source' })}
        {field('licence_url', 'Link to the licence text', { type: 'url', placeholder: 'https://…' })}
        <label>Commercial use
          <select name="reuse" defaultValue={v.reuse ?? 'unknown'}>
            {Object.entries(REUSE).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Credit and conditions<textarea name="attribution" rows={3} maxLength={2000} defaultValue={v.attribution} /></label>
        <label>Licence checked on<input ref={checkedOn} name="licence_checked_on" type="date" max={today()} disabled={!owner} defaultValue={v.licence_checked_on} /></label>
        {owner
          ? <button type="button" onClick={() => { if (checkedOn.current) checkedOn.current.value = today(); }}>I checked it today</button>
          : <p className="fine">Only an owner can mark the licence as checked.</p>}
      </fieldset>
      <fieldset>
        <legend>File details</legend>
        {field('formats', 'Formats', { placeholder: 'FBX, BLEND' })}
        {field('file_size', 'File size', { placeholder: '80 MB' })}
        {field('texture_res', 'Texture size', { placeholder: '4096 × 4096' })}
        {field('units', 'Units', { placeholder: 'Metres' })}
        {yesNoField('rigged', 'Rigged')}
        {yesNoField('animated', 'Animated')}
      </fieldset>
      <label>Upload preview images (JPG, PNG or WebP, 5 MB each)
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading || locked}
          onChange={(e) => { const input = e.currentTarget; if (input.files) void addImages(input.files).then(() => { input.value = ''; }); }} />
      </label>
      {note && <p role="status">{note}</p>}
      <label>Preview image links, one per line<textarea ref={box} name="images" rows={3} defaultValue={v.images} /></label>
      <label>What each picture shows, one line per picture, same order (read aloud by screen readers)
        <textarea name="image_alts" rows={3} maxLength={2000} defaultValue={v.image_alts} />
      </label>
      {field('position', 'Order in “Featured” (lower comes first)', { type: 'number' })}
      <label className="check"><input type="checkbox" name="is_free" defaultChecked={v.is_free === 'on'} /> Free</label>
      {owner && <label className="check"><input type="checkbox" name="published" defaultChecked={v.published === 'on'} /> Live on the site</label>}
      <p className="fine">{locked ? 'This asset is live. Only an owner can change it.' : owner ? 'Unticked means draft.' : 'Saved as a draft. An owner publishes it.'}</p>
      {state.error && <p role="alert">{state.error}</p>}
      <button className="p" disabled={pending || uploading || locked}>{pending ? 'Saving…' : 'Save asset'}</button>
    </form>
  );
}
