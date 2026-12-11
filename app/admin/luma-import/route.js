import { extractLuma, fetchLumaPage } from './extract.mjs';

export const dynamic = 'force-dynamic';
const respond = (status, data = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  const api = process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL;
  const key = process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_KEY;
  if (!api || !key) return respond(503);
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return respond(401);
  const id = new URL(request.url).searchParams.get('event');
  const eventId = /^evt-[A-Za-z0-9]{1,76}$/.test(id ?? '');
  if (!eventId && !/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(id ?? '')) return respond(400);
  try {
    const membership = await fetch(`${api.replace(/\/+$/, '')}/rest/admins?select=user_id&limit=1`, {
      headers: { apikey: key, authorization }, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    if ([401, 403].includes(membership.status)) return respond(membership.status);
    if (!membership.ok) return respond(503);
    const admins = await membership.json();
    if (!Array.isArray(admins) || admins.length !== 1) return respond(403);
    const page = await fetchLumaPage(id, eventId);
    if (!page?.ok || !page.body || !page.headers.get('content-type')?.includes('text/html')) return respond(422);
    const reader = page.body.getReader(), decoder = new TextDecoder();
    let html = '', size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024 * 1024) { await reader.cancel(); return respond(422); }
      html += decoder.decode(value, { stream: true });
    }
    const event = extractLuma(html + decoder.decode(), eventId ? id : null);
    return event ? respond(200, event) : respond(422);
  } catch { return respond(503); }
}
