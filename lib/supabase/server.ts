import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { supabaseEnv } from './env';

/** Client that acts as whoever is signed in. */
export async function serverClient() {
  const store = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Pages can't set cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Call at the top of every admin page and action. The database enforces this too. */
export async function requireAdmin() {
  const db = await serverClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: isAdmin } = await db.rpc('is_admin');
  if (!isAdmin) redirect('/admin/login?denied=1');
  return db;
}
