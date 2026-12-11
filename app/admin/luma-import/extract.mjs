export function extractLuma(html, id) {
  const json = /<script\s+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
  const event = json && JSON.parse(json).props?.pageProps?.initialData?.data?.event;
  if (!event || !/^evt-[A-Za-z0-9]{1,76}$/.test(event.api_id ?? '') || (id && event.api_id !== id) || typeof event.name !== 'string' || !event.name.trim()) return null;
  const timestamp = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : '';
  const address = event.geo_address_visibility === 'public' ? event.geo_address_info : null;
  const place = address?.localized?.es ?? address;
  const location = [place?.address, place?.short_address].filter(value => typeof value === 'string' && value.trim()).join(' · ');
  return { lumaId: event.api_id, title: event.name.trim().slice(0, 120), start: timestamp(event.start_at), end: timestamp(event.end_at), location: location.slice(0, 200), online: event.location_type === 'online' };
}

export async function fetchLumaPage(identifier, eventId, fetcher = fetch) {
  const url = new URL(`https://luma.com/${eventId ? 'event/' : ''}${identifier}`);
  const options = { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(6000) };
  const page = await fetcher(url, options);
  if (![301, 302, 303, 307, 308].includes(page.status)) return page;
  const location = page.headers.get('location');
  await page.body?.cancel();
  if (!location) return null;
  const target = new URL(location, url);
  if (target.origin !== url.origin || target.username || target.password || target.search || target.hash || !/^\/[A-Za-z0-9][A-Za-z0-9_-]{0,99}\/?$/.test(target.pathname)) return null;
  return fetcher(target, options);
}
