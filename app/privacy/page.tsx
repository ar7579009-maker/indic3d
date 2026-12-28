import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { Contact } from '../components/contact';
import { SiteHeader } from '../components/site-header';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };

export default async function Privacy() {
  const settings = await getSettings();
  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <h1>Privacy notice</h1>
        <p className="fine">Last updated December 2026</p>
        <p>This says what Indic3D collects, why, how long it is kept and how you get it removed. We don’t sell personal data or show adverts.</p>

        <h2>What we collect and why</h2>
        <ul>
          <li><strong>Asset requests:</strong> what you asked for and your email, to reply to you. Deleted after about 12 months.</li>
          <li><strong>Reports and removal requests:</strong> the reason, your description and your email, to look into the problem and answer you. Deleted about 12 months after being resolved.</li>
          <li><strong>Accounts</strong> (only if you share your work): your name, email address and profile picture link from Google, your display name, when you accepted the terms, and what you upload. Kept until you ask us to delete the account.</li>
          <li><strong>Searches that found nothing:</strong> the words searched, with no name, account or address attached, to decide which assets to add. Deleted after about six months.</li>
          <li><strong>Visit statistics:</strong> {settings.analytics_token ? 'page views are counted with Cloudflare Web Analytics, which sets no cookies.' : 'we don’t currently run analytics.'}</li>
          <li><strong>Sign-in cookies:</strong> used only to keep you signed in.</li>
        </ul>

        <h2>Who handles it for us</h2>
        <ul>
          <li>Supabase (database, sign-in and files) and Netlify (website hosting). They keep ordinary server logs, such as IP addresses.</li>
          <li>Cloudflare, where we use it for file storage or visit statistics.</li>
          <li>Telegram, which carries alerts to us about new requests, reports and uploads. They never include your email address.</li>
          <li>Cloudflare (file storage and visit statistics, when switched on).</li>
          <li>Google, if you sign in with Google.</li>
          <li>Telegram, which carries our internal alerts. An alert may include the text of a request or the title of a reported asset, but not your email address.</li>
        </ul>
        <p>These services may store data outside India. Preview images on some listings load from the sites that host them, and their privacy rules apply to those downloads.</p>

        <h2>Your choices</h2>
        <p>You can ask to see, correct or delete your data, or withdraw consent. Use the <Link href="/report">report form</Link> and choose the personal data option, or write to us. Withdrawing consent means we delete your account and uploads.</p>
        <p>Accounts are only for people aged 18 or over.</p>

        <h2>Complaints</h2>
        <p>Grievance contact: <Contact settings={settings} />. We acknowledge complaints within 24 hours and resolve them within seven days, sooner for serious ones. If you are not satisfied, you may be able to take a data protection complaint to the Data Protection Board of India.</p>
      </main>
    </>
  );
}
