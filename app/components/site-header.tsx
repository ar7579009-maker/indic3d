'use client';
import Link from 'next/link';
import { TYPES } from '@/lib/catalogue';

type Controls = {
  q: string;
  type: string;
  onSearch: (q: string) => void;
  onSubmit: () => void;
  onType: (type: string) => void;
  onHome: () => void;
};

/** On the catalogue page `controls` filters in place; elsewhere the search and tabs are ordinary links. */
export function SiteHeader({ controls }: { controls?: Controls }) {
  const tabs = [['', 'All assets'], ...TYPES];
  const focusRequest = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById('request')?.scrollIntoView();
    document.querySelector<HTMLInputElement>('#rf input')?.focus({ preventScroll: true });
  };
  return (
    <header>
      <div className="w top">
        <Link className="logo" href="/" onClick={controls?.onHome}>Indic3D</Link>
        <form
          id="sf" role="search" action="/"
          onSubmit={controls && ((e) => { e.preventDefault(); controls.onSubmit(); })}
        >
          <input
            id="q" name="q" type="search" placeholder="Search fort, banyan, rickshaw" aria-label="Search assets"
            {...(controls ? { value: controls.q, onChange: (e: React.ChangeEvent<HTMLInputElement>) => controls.onSearch(e.target.value) } : {})}
          />
        </form>
        <a className="p" href="#request" onClick={focusRequest}>Request an asset</a>
      </div>
      <nav className="w tabs" aria-label="Asset type">
        {tabs.map(([value, label]) =>
          controls ? (
            <button key={label} type="button" aria-pressed={controls.type === value} onClick={() => controls.onType(value)}>{label}</button>
          ) : (
            <Link key={label} href={value ? `/?type=${encodeURIComponent(value)}` : '/'}>{label}</Link>
          ),
        )}
      </nav>
    </header>
  );
}
