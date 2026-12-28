import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="w">
        <Link href="/account">Share your work</Link>
        <Link href="/report">Report or request removal</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </div>
    </footer>
  );
}
