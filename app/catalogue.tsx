'use client';
import { useEffect, useState } from 'react';
import { CATEGORIES, colour, tint, TYPES, type CardData } from '@/lib/catalogue';
import { logMissedSearch } from './actions';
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

const PAGE = 60;

function matches(a: CardData, f: Filters, skip?: 'cat') {
  const text = `${a.title} ${a.category} ${a.text}`.toLowerCase();
  return (
    (!f.type || a.type === f.type) &&
    (skip === 'cat' || !f.cat || a.category === f.cat) &&
    (!f.src || a.source === f.src) &&
    (!f.free || a.is_free) &&
    f.q.toLowerCase().trim().split(/\s+/).every((word) => text.includes(word))
  );
}

const showResults = () => requestAnimationFrame(() => document.getElementById('res')?.scrollIntoView());

export function Catalogue({ initial, total, children }: { initial: CardData[]; total: number; children: React.ReactNode }) {
  const [assets, setAssets] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [f, setF] = useState<Filters>(EMPTY);
  const [ready, setReady] = useState(false);

  // Filters live in the address bar, so results can be shared and the back button keeps them.
  useEffect(() => { setF(fromUrl(window.location.search)); setReady(true); }, []);
  useEffect(() => {
    if (total <= initial.length) return;
    fetch('/catalogue.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setAssets)
      .catch(() => setFailed(true));
  }, [total, initial.length]);
  useEffect(() => { setShown(PAGE); }, [f]);
  useEffect(() => {
    if (ready) window.history.replaceState(null, '', toUrl(f) + window.location.hash);
  }, [f, ready]);
  useEffect(() => {
    const tone = tint(f.cat, f.type);
    if (!tone) return;
    document.body.style.setProperty('--bg', tone);
    document.body.classList.add('tinted');
    return () => {
      document.body.style.removeProperty('--bg');
      document.body.classList.remove('tinted');
    };
  }, [f.cat, f.type]);
  // Only record a search as missed once the whole list has arrived.
  const complete = assets.length >= total;
  useEffect(() => {
    if (!ready || !complete || !f.q.trim() || assets.some((a) => matches(a, { ...EMPTY, q: f.q }))) return;
    const timer = setTimeout(() => void logMissedSearch(f.q), 1500);
    return () => clearTimeout(timer);
  }, [f.q, ready, complete, assets]);

  const set = (patch: Partial<Filters>) => setF((old) => ({ ...old, ...patch }));
  const choose = (patch: Partial<Filters>) => { set(patch); showResults(); };

  const list = assets.filter((a) => matches(a, f));
  if (f.sort === 'az') list.sort((a, b) => a.title.localeCompare(b.title));
  const forCategories = assets.filter((a) => matches(a, f, 'cat'));
  const sources = [...new Set(assets.map((a) => a.source))].sort();
  const loading = !complete && !failed;
  const unfiltered = !f.type && !f.cat && !f.src && !f.free && !f.q.trim();
  const found = loading && unfiltered ? total : list.length;

  const filtered = Boolean(f.q || f.type || f.cat || f.src || f.free);
  const request = () => {
    const input = document.querySelector<HTMLInputElement>('#rf input[name=asset]');
    if (!input) return;
    input.value = f.q;
    input.scrollIntoView({ block: 'center' });
    document.querySelector<HTMLInputElement>('#rf input[name=email]')?.focus({ preventScroll: true });
  };

  return (
    <>
      <SiteHeader controls={{
        q: f.q,
        onSearch: (q) => set({ q }),
        onSubmit: () => { showResults(); (document.activeElement as HTMLElement | null)?.blur(); },
        onHome: () => setF(EMPTY),
      }} />
      <main className="w">
        <div id="browse">
          <h1>Indian assets for VFX and 3D production</h1>
          <p className="sub">Models, scans and reference from across the subcontinent, with the source shown on every listing.</p>
          {total === 0 && (
            <p className="empty" role="status">
              The catalogue is temporarily under review while we verify previews and reuse terms. You can request an asset below.
            </p>
          )}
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
          <section id="res">
            <div className="filters">
              <div className="chips">
                {['', ...CATEGORIES.map(([name]) => name)].map((name) => (
                  <button key={name} type="button" aria-pressed={f.cat === name} onClick={() => choose({ cat: name })}
                    style={{ '--c': name ? colour(name) : undefined } as React.CSSProperties}>
                    {name || 'All categories'}{!loading && ` (${name ? forCategories.filter((a) => a.category === name).length : forCategories.length})`}
                  </button>
                ))}
              </div>
              <select aria-label="Type" value={f.type} onChange={(e) => set({ type: e.target.value })}>
                <option value="">All types</option>
                {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <select aria-label="Source" value={f.src} onChange={(e) => set({ src: e.target.value })}>
                <option value="">All sources</option>
                {sources.map((name) => <option key={name}>{name}</option>)}
              </select>
              <select aria-label="Sort" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                <option value="">Featured</option>
                <option value="az">Name A to Z</option>
              </select>
              <label className="freeonly"><input type="checkbox" checked={f.free} onChange={(e) => set({ free: e.target.checked })} /> Free only</label>
              {filtered && <button type="button" onClick={() => setF(EMPTY)}>Clear filters</button>}
            </div>
            <p aria-live="polite">{loading && !unfiltered ? 'Loading all assets…' : `${found} ${found === 1 ? 'asset' : 'assets'}`}</p>
            <div className="grid">
              {list.slice(0, shown).map((a) => <Card key={a.id} asset={a} />)}
              {!list.length && !loading && (total > 0 || f.q) && (
                <div className="empty">
                  <p>Nothing matches yet.</p>
                  {f.q && <button type="button" className="p" onClick={request}>Request “{f.q}”</button>}
                </div>
              )}
            </div>
            {failed && <p role="alert">Couldn’t load the full list. Reload the page to try again.</p>}
            {list.length > shown && (
              <button type="button" className="more" onClick={() => setShown((n) => n + PAGE)}>Show more</button>
            )}
          </section>
        </div>
        {children}
      </main>
    </>
  );
}
