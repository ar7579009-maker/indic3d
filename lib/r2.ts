import 'server-only';
import { AwsClient } from 'aws4fetch';

// Cloudflare R2 is optional. Without these variables, files stay in Supabase Storage.
function config() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT } = process.env;
  if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !(R2_ACCOUNT_ID || R2_ENDPOINT)) return null;
  const endpoint = R2_ENDPOINT || `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
  const client = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto', retries: 2,
  });
  return { client, bucket: `${endpoint}/${R2_BUCKET}` };
}

export const r2Ready = () => config() !== null;

function target(key: string) {
  const c = config();
  if (!c) throw new Error('File storage (R2) is not configured.');
  // A "." or ".." part is folded away when the URL is built and could leave the folder.
  if (key.split('/').some((part) => part === '' || part === '.' || part === '..')) throw new Error('Bad file key.');
  return { client: c.client, url: new URL(`${c.bucket}/${key.split('/').map(encodeURIComponent).join('/')}`) };
}

async function presign(key: string, method: string, seconds: number, headers: Record<string, string> = {}, query: Record<string, string> = {}) {
  const { client, url } = target(key);
  url.searchParams.set('X-Amz-Expires', String(seconds));
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  const signed = await client.sign(url.toString(), { method, headers, aws: { signQuery: true, allHeaders: true } });
  return signed.url;
}

/** An upload link for exactly this size that can't overwrite an existing file. */
export async function r2PutUrl(key: string, size: number) {
  const headers = { 'content-type': 'application/octet-stream', 'if-none-match': '*' };
  return { url: await presign(key, 'PUT', 600, { ...headers, 'content-length': String(size) }), headers };
}

export const r2GetUrl = (key: string, fileName: string, seconds: number) =>
  presign(key, 'GET', seconds, {}, { 'response-content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}` });

export async function r2Size(key: string) {
  const { client, url } = target(key);
  const res = await client.fetch(url.toString(), { method: 'HEAD' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`R2 check failed (${res.status}).`);
  return Number(res.headers.get('content-length'));
}

export async function r2Write(key: string, body: string) {
  const { client, url } = target(key);
  const res = await client.fetch(url.toString(), { method: 'PUT', body });
  if (!res.ok) throw new Error(`R2 write failed (${res.status}).`);
}

export async function r2Delete(key: string) {
  const { client, url } = target(key);
  const res = await client.fetch(url.toString(), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) throw new Error(`R2 delete failed (${res.status}).`);
}

/** Uploaded objects under a prefix that are more than three hours old. */
export async function r2OldKeys(prefix: string) {
  const c = config();
  if (!c) return [];
  const res = await c.client.fetch(`${c.bucket}?list-type=2&prefix=${encodeURIComponent(prefix)}`);
  if (!res.ok) throw new Error(`R2 listing failed (${res.status}).`);
  const limit = Date.now() - 3 * 3600_000;
  return [...(await res.text()).matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)].flatMap(([, item]) => {
    const key = item.match(/<Key>([^<]+)<\/Key>/)?.[1];
    const at = Date.parse(item.match(/<LastModified>([^<]+)<\/LastModified>/)?.[1] ?? '');
    return key && at < limit ? [key] : [];
  });
}
