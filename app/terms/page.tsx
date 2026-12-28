import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/data';
import { Contact } from '../components/contact';
import { SiteHeader } from '../components/site-header';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Terms', alternates: { canonical: '/terms' } };

export default async function Terms() {
  const settings = await getSettings();
  return (
    <>
      <SiteHeader />
      <main className="w prose">
        <h1>Terms of use</h1>
        <p className="fine">Last updated December 2026</p>

        <h2>Using assets</h2>
        <p>Each listing shows its source and, where we know it, its licence. You must follow that licence. Listings marked “Licence not checked” have no permission from us: ask the creator before using them. Assets hosted elsewhere also follow that site’s terms.</p>

        <h2>Sharing your work</h2>
        <ul>
          <li>You must be 18 or over.</li>
          <li>Upload only work you made or have the right to share, including textures, scans and reference used in it.</li>
          <li>You keep ownership. You choose a licence for others, and you allow Indic3D to store, show and distribute your upload while it is listed.</li>
          <li>Every upload is reviewed before it appears. We may refuse or remove any upload, and block accounts that break these terms.</li>
          <li>Licences already given to people who downloaded your work continue after removal.</li>
        </ul>

        <h2>Not allowed</h2>
        <ul>
          <li>Work that infringes copyright, trademarks or other rights.</li>
          <li>Sexual, obscene or intimate material, anything harmful to children, or content that impersonates or harasses a person.</li>
          <li>Hateful or violent content, or content that encourages crime or religious or caste hostility.</li>
          <li>Content that threatens the sovereignty, security or public order of India, or breaks any law.</li>
          <li>Another person’s private information, malware, or files disguised as something else.</li>
          <li>Misleading or false material, including AI-generated content presented as real. Say in the description if AI was used.</li>
        </ul>

        <h2>Complaints and removal</h2>
        <p>Use <Link href="/report">Report or request removal</Link>, or contact our grievance officer: <Contact settings={settings} />.</p>
        <ul>
          <li>We acknowledge complaints within 24 hours and resolve them within seven days.</li>
          <li>Complaints about unlawful or harmful content are acted on within 36 hours.</li>
          <li>Sexual or intimate imagery and impersonation complaints are acted on within 2 hours.</li>
          <li>Lawful orders from a court or government authority are acted on within 3 hours.</li>
        </ul>

        <h2>No warranty</h2>
        <p>Assets and information are provided as they are. Check accuracy and licensing before using anything in your work.</p>
      </main>
    </>
  );
}
