import Link from 'next/link';
import { SiteHeader } from './components/site-header';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="w">
        <h1>That page isn’t here</h1>
        <p className="sub"><Link href="/">Back to all assets</Link></p>
      </main>
    </>
  );
}
