'use server';
import { createClient } from '@supabase/supabase-js';
import { supabaseEnv } from '@/lib/supabase/env';

export type RequestState = { ok?: boolean; message: string; asset?: string; email?: string; n: number };

export async function sendRequest(prev: RequestState, form: FormData): Promise<RequestState> {
  const asset = String(form.get('asset') ?? '').trim();
  const email = String(form.get('email') ?? '').trim();
  const n = prev.n + 1;
  const fail = (message: string) => ({ message, asset, email, n });

  // Hidden field that people never see; bots tend to fill it.
  if (form.get('website')) return { ok: true, message: 'Request sent.', n };
  if (asset.length < 2 || asset.length > 500) return fail('Describe what you need in 2 to 500 characters.');
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Check the email address.');

  const { url, key } = supabaseEnv();
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await db.from('asset_requests').insert({ asset, email });
  if (error) {
    if (error.message.includes('too_many_requests')) return fail('Too many requests just now. Try again in an hour.');
    console.error('Request insert failed:', error.message);
    return fail('Couldn’t send your request. Try again.');
  }
  return { ok: true, message: 'Request sent.', n };
}
