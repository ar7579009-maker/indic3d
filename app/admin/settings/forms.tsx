'use client';
import { useActionState } from 'react';
import type { Settings } from '@/lib/data';
import { saveAlerts, saveSettings } from '../platform-actions';

export function SiteForm({ settings }: { settings: Settings }) {
  const [state, action, pending] = useActionState(saveSettings, { message: '', n: 0 });
  return (
    <form action={action} className="stack">
      <label>Grievance contact name<input name="contact_name" maxLength={100} defaultValue={settings.contact_name} /></label>
      <label>Grievance contact email (shown publicly)<input name="contact_email" type="email" defaultValue={settings.contact_email} /></label>
      <label>Cloudflare Web Analytics token<input name="analytics_token" maxLength={64} defaultValue={settings.analytics_token} /></label>
      <label className="check"><input type="checkbox" name="uploads_open" defaultChecked={settings.uploads_open} /> Open uploads to the public</label>
      {state.message && <p role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <button className="p" disabled={pending}>Save settings</button>
    </form>
  );
}

export function AlertForm({ connected }: { connected: boolean }) {
  const [state, action, pending] = useActionState(saveAlerts, { message: '', n: 0 });
  return (
    <form action={action} className="stack">
      <p>{connected ? 'Connected. The saved token is never shown again.' : 'Not connected.'}</p>
      <label>Bot token from @BotFather<input name="token" type="password" autoComplete="off" /></label>
      <label>Your chat ID<input name="chat" inputMode="numeric" autoComplete="off" /></label>
      {state.message && <p role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <div className="row">
        <button className="p" name="intent" value="save" disabled={pending}>Save alerts</button>
        {connected && <button name="intent" value="test" disabled={pending}>Send test</button>}
        {connected && <button name="intent" value="remove" disabled={pending}>Turn off</button>}
      </div>
    </form>
  );
}
