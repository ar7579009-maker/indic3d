'use client';
import { useEffect, useState } from 'react';
import { BASE_COLOUR, colour, type Asset } from '@/lib/catalogue';
import { Card } from './components/card';
import { HERO } from './components/hero-items';
import { SiteHeader } from './components/site-header';

const EMPTY = { type: '', cat: '', src: '', free: false, q: '', sort: '' };
type Filters = typeof EMPTY;

function fromUrl(search: string): Filters {
  const p = new URLSearchParams(search);
  const get = (k: string) => p.get(k) ?? '';
  return { type: get('type'), cat: get('cat'), src: get('src'), free: get('free') === '1', q: get('q'), sort: get('sort') };
}

function toUrl(f: Filters) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v === true ? '1' : v);
  return p.size ? `/?${p}` : '/';
}

function matches(a: Asset, f: Filters, skip?: 'cat') {
  const text = `${a.title} ${a.description} ${a.keywords} ${a.category}`.toLowerCase();
  return (
    (!f.type || a.type === f.type) &&
    (skip === 'cat' || !f.cat || a.category === f.cat) &&
    (!f.src || a.source === f.src) &&
    (!f.free || a.is_free) &&
    f.q.toLowerCase().trim().split(/\s+/).every((word) => text.includes(word))
  );
}

const showResults = () => requestAnimationFrame(() => document.getElementById('res')?.scrollIntoView());

export function Catalogue({ assets, children }: { assets: Asset[]; children: React.ReactNode }) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [ready, setReady] = useState(false);

  // Filters live in the address bar, so results can be shared and the back button keeps them.
  useEffect(() => { setF(fromUrl(window.location.search)); setReady(true); }, []);
  useEffect(() => {
    if (ready) window.history.replaceState(null, '', toUrl(f) + window.location.hash);
  }, [f, ready]);
  useEffect(() => {
    document.body.style.setProperty('--bg', f.cat ? colour(f.cat) : BASE_COLOUR);
    return () => { document.body.style.removeProperty('--bg'); };
  }, [f.cat]);

  const set = (patch: Partial<Filters>) => setF((old) => ({ ...old, ...patch }));
  const choose = (patch: Partial<Filters>) => { set(patch); showResults(); };

  const list = assets.filter((a) => matches(a, f));
  if (f.sort === 'az') list.sort((a, b) => a.title.localeCompare(b.title));
  const forCategories = assets.filter((a) => matches(a, f, 'cat'));
  const sources = [...new Set(assets.map((a) => a.source))].sort();
  const categories = [...new Set(assets.map((a) => a.category))];

  return (
    <>
      <SiteHeader controls={{
        q: f.q,
        type: f.type,
        onSearch: (q) => set({ q }),
        onSubmit: () => { showResults(); (document.activeElement as HTMLElement | null)?.blur(); },
        onType: (type) => choose({ type }),
        onHome: () => setF(EMPTY),
      }} />
      <main className="w">
        <div id="browse">
          <h1>Indian assets for VFX and 3D production</h1>
          <p className="sub">Models, scans and reference from across the subcontinent, with the source shown on every listing.</p>
          <nav id="hero" aria-label="Categories">
            {HERO.map((h) => (
              <button
                key={h.label} type="button" style={{ left: h.left, top: h.top, width: h.width }}
                aria-pressed={f[h.key] === h.value}
                onClick={() => choose({ cat: '', type: '', [h.key]: h.value })}
              >
                <span>{h.label}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.image} alt="" />
              </button>
            ))}
          </nav>
          <div className="main" id="res">
            <aside>
              <div style={{ display: 'contents' }}>
                {['', ...categories].map((name) => (
                  <button key={name} type="button" aria-pressed={f.cat === name} onClick={() => choose({ cat: name })}>
                    <span>{name || 'All categories'}</span>
                    <span>{name ? forCategories.filter((a) => a.category === name).length : forCategories.length}</span>
                  </button>
                ))}
              </div>
              <select aria-label="Source" value={f.src} onChange={(e) => set({ src: e.target.value })}>
                <option value="">All sources</option>
                {sources.map((s) => <option key={s}>{s}</option>)}
              </select>
              <label>
                <input type="checkbox" checked={f.free} onChange={(e) => set({ free: e.target.checked })} /> Free only
              </label>
            </aside>
            <section>
              <div className="bar">
                <span aria-live="polite">{list.length} {list.length === 1 ? 'asset' : 'assets'}</span>
                <select aria-label="Sort" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                  <option value="">Featured</option>
                  <option value="az">Name A to Z</option>
                </select>
              </div>
              <div className="grid">
                {list.map((a) => <Card key={a.id} asset={a} />)}
                {!list.length && <p>No assets match yet. Clear a filter, or send a request below.</p>}
              </div>
            </section>
          </div>
        </div>
        {children}
      </main>
    </>
  );
}
