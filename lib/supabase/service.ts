import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { supabaseEnv } from './env';

export const serviceReady = () => Boolean(process.env.SUPABASE_SECRET_KEY);

/** Full-access client for the few steps contributors must not do on their own. Check who is asking first. */
export function serviceClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error('Set SUPABASE_SECRET_KEY to accept uploads.');
  return createClient(supabaseEnv().url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
