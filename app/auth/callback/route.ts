import { redirect } from 'next/navigation';
import { serverClient } from '@/lib/supabase/server';

/** Google sends people back here; swap the one-time code for a session cookie. */
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code');
  let ok = false;
  if (code) {
    const db = await serverClient();
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
  }
  redirect(ok ? '/account' : '/account?error=signin');
}
