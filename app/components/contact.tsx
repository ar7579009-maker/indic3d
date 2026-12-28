import Link from 'next/link';
import type { Settings } from '@/lib/data';

export function Contact({ settings }: { settings: Settings }) {
  return settings.contact_email ? (
    <>{settings.contact_name}, <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></>
  ) : (
    <>through the <Link href="/report">report form</Link></>
  );
}
