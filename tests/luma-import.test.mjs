import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractLuma, fetchLumaPage } from '../app/admin/luma-import/extract.mjs';

const event = { api_id: 'evt-Test', name: 'Taller', start_at: '2026-12-17T22:00:00Z', end_at: '2026-12-18T00:30:00Z', geo_address_visibility: 'public', geo_address_info: { address: 'UPDS', short_address: 'Irigoyen 1555' } };
const page = event => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { initialData: { data: { event } } } } })}</script>`;

test('imports the event dates and public venue only for the matching ID', () => {
  assert.deepEqual(extractLuma(page(event), 'evt-Test'), { lumaId: 'evt-Test', title: 'Taller', start: '2026-12-17T22:00:00.000Z', end: '2026-12-18T00:30:00.000Z', location: 'UPDS · Irigoyen 1555', online: false });
  assert.equal(extractLuma(page({ ...event, geo_address_visibility: 'registration' }), null).location, '');
  assert.equal(extractLuma(page(event), 'evt-Wrong'), null);
});

test('only follows canonical redirects on Luma', async () => {
  const calls = [];
  const result = await fetchLumaPage('evt-Test', true, async url => {
    calls.push(url.href);
    return calls.length === 1 ? new Response(null, { status: 302, headers: { location: '/taller' } }) : new Response('ok');
  });
  assert.equal(await result.text(), 'ok');
  assert.deepEqual(calls, ['https://luma.com/event/evt-Test', 'https://luma.com/taller']);
  assert.equal(await fetchLumaPage('evt-Test', true, async () => new Response(null, { status: 302, headers: { location: 'https://example.com/taller' } })), null);
});
