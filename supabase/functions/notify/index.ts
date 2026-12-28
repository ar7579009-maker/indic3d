// Telegram alert for new rows. Sends no email addresses.
Deno.serve(async (req) => {
  const secret = Deno.env.get('HOOK_SECRET');
  if (!secret || req.headers.get('x-hook-secret') !== secret) return new Response(null, { status: 401 });
  const { table, record, old_record } = await req.json();
  if (table === 'assets' && (record.review_status !== 'submitted' || old_record?.review_status === 'submitted'))
    return new Response(null);
  const text = table === 'assets' ? 'New upload to review. See /admin/review' : table === 'reports'
    ? `Removal report (${record.reason}). See /admin/reports`
    : `New request: ${record.asset}. See /admin/requests`;
  const res = await fetch(`https://api.telegram.org/bot${Deno.env.get('TELEGRAM_TOKEN')}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: Deno.env.get('TELEGRAM_CHAT_ID'), text }),
  });
  return new Response(null, { status: res.ok ? 200 : 502 });
});
