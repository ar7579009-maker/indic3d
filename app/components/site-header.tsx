'use client';
import Link from 'next/link';

type Controls = {
  q: string;
  onSearch: (q: string) => void;
  onSubmit: () => void;
  onHome: () => void;
};

/** On the catalogue page `controls` searches in place; elsewhere the search is an ordinary form. */
export function SiteHeader({ controls }: { controls?: Controls }) {
  const focusRequest = (e: React.MouseEvent) => {
    const section = document.getElementById('request');
    if (!section) return; // No form on this page: follow the link to the home page's.
    e.preventDefault();
    section.scrollIntoView();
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
        <Link className="share" href="/account" prefetch={false}>Upload</Link>
        <a className="p" href="/#request" onClick={focusRequest}>Request an asset</a>
      </div>
    </header>
  );
}
