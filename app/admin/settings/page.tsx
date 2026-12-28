import { r2Ready } from '@/lib/r2';
import { requireOwner } from '@/lib/supabase/server';
import { serviceReady } from '@/lib/supabase/service';
import { AdminNav } from '../nav';
import { AlertForm, SiteForm } from './forms';
import { SetupNeeded } from '../setup-needed';

export default async function SettingsPage() {
  const db = await requireOwner();
  const { data, error } = await db.from('site_settings').select('*').maybeSingle();
  if (error || !data) return <SetupNeeded title="Settings" detail={error?.message} />;
  const { data: connected } = await db.rpc('alerts_connected');
  return (
    <>
      <AdminNav />
      <h1>Settings</h1>
      <ul>
        <li>Contributor uploads: {serviceReady() ? 'server key set' : 'need the SUPABASE_SECRET_KEY variable in Netlify'}</li>
        <li>File storage: {r2Ready() ? 'Cloudflare R2 for new files' : 'Supabase Storage (R2 not configured)'}</li>
      </ul>
      <h2>Site</h2>
      <SiteForm settings={data} />
      <h2>Telegram alerts</h2>
      <AlertForm connected={Boolean(connected)} />
    </>
  );
}
