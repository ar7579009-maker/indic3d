import { NextResponse } from 'next/server';
import { downloadUrl } from '@/lib/files';
import { requireOwner } from '@/lib/supabase/server';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await requireOwner();
  const id = Number((await params).id);
  const { data: file } = Number.isSafeInteger(id)
    ? await db.from('submission_files').select('*').eq('id', id).maybeSingle()
    : { data: null };
  if (!file) return new NextResponse('File not found.', { status: 404 });
  return NextResponse.redirect(await downloadUrl(db, file), { headers: { 'Cache-Control': 'private, no-store' } });
}
