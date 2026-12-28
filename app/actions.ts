'use server';
import { createClient } from '@supabase/supabase-js';
import { REASONS } from '@/lib/reports';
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

const anonClient = () => {
  const { url, key } = supabaseEnv();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
};

export type ReportState = { ok?: boolean; message: string; values?: Record<string, string>; n: number };

export async function sendReport(prev: ReportState, form: FormData): Promise<ReportState> {
  const text = (k: string) => String(form.get(k) ?? '').trim();
  const values = { reason: text('reason'), details: text('details'), email: text('email') };
  const n = prev.n + 1;
  const fail = (message: string) => ({ message, values, n });
  const done = { ok: true, message: 'Report sent. We’ll reply by email within 24 hours.', n };

  if (form.get('website')) return done;
  if (!REASONS.some(([r]) => r === values.reason)) return fail('Choose a reason.');
  if (values.details.length < 5 || values.details.length > 2000) return fail('Describe the problem in 5 to 2,000 characters.');
  if (values.email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) return fail('Check the email address.');

  const { error } = await anonClient().from('reports').insert({ ...values, asset_id: Number(text('asset_id')) || null });
  if (error) {
    if (error.message.includes('too_many_requests')) return fail('Too many reports just now. Try again in an hour.');
    console.error('Report insert failed:', error.message);
    return fail('Couldn’t send your report. Try again.');
  }
  return done;
}

/** Records a search that found nothing, to show which assets to add. No visitor details are kept. */
export async function logMissedSearch(q: string) {
  if (typeof q !== 'string' || q.length > 80) return;
  await anonClient().rpc('log_search_miss', { q });
}
