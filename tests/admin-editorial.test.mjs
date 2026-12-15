import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDraft, buildPreview, formValues, parseLuma, previewReady, toBoliviaInput } from '../app/admin/editorial.mjs';

test('Luma inputs normalize trusted IDs and short links without following redirects', () => {
  const canonical = { lumaId: 'evt-Abc1', url: 'https://luma.com/event/evt-Abc1', mode: 'embed' };
  assert.deepEqual(parseLuma(' evt-Abc1 ', 'embed'), canonical);
  assert.deepEqual(parseLuma('https://lu.ma/event/evt-Abc1/?utm_source=foo#bar', 'embed'), canonical);
  assert.deepEqual(parseLuma('https://lu.ma/short/?source=foo#bar', 'link'), { lumaId: null, url: 'https://lu.ma/short', mode: 'link' });
  for (const input of ['https://lu.ma.evil/slug', 'https://luma.com@evil.invalid/slug', 'https://x@luma.com/slug', 'https://lu.ma:444/slug', 'https://luma.com/calendar', 'https://luma.com/invalid/path', 'http://luma.com/event/evt-Abc1', 'javascript:void(0)']) {
    assert.throws(() => parseLuma(input, 'link'), { field: 'luma' });
  }
  assert.throws(() => parseLuma('https://lu.ma/short', 'embed'), { field: 'luma' });
});

test('event conversion is independent of the browser time zone, and rejects reversed and impossible dates', () => {
  const values = { title: 'Taller', description: 'Descripción', start: '2026-12-17T18:00', end: '2026-12-17T20:45', location: 'UPDS', luma: 'evt-Example', mode: 'embed' };
  const data = buildDraft('event', values);
  assert.equal(data.start, '2026-12-17T22:00:00.000Z');
  assert.equal(data.end, '2026-12-18T00:45:00.000Z');
  assert.equal(toBoliviaInput('2026-12-18T00:45:00Z'), '2026-12-17T20:45:00');
  assert.equal(formValues('event', { data }).luma, 'evt-Example');
  assert.ok(!Object.hasOwn(data, 'luma'));
  assert.throws(() => buildDraft('event', { ...values, start: '2026-02-30T18:00' }), { field: 'start' });
  assert.throws(() => buildDraft('event', { ...values, end: values.start }), { field: 'end' });
  assert.throws(() => buildDraft('event', { ...values, location: '' }), { field: 'location' });
  assert.equal(buildDraft('event', { ...values, location: '', online: true, resourcesUrl: '/kit/file.zip' }).resourcesUrl, '/kit/file.zip');
});

test('project payloads accept only canonical repo paths and valid public image references', () => {
  const values = { nombre: 'Proyecto', descripcion: 'Descripción', repo: 'https://github.com/Cumulo/demo/', imagen: '/assets/demo.png', orden: '3' };
  assert.deepEqual(buildDraft('project', values), { ...values, repo: 'https://github.com/Cumulo/demo', orden: 3 });
  for (const repo of ['https://github.com.evil/Cumulo/demo', 'https://github.com/Cumulo/demo/tree/main', 'https://github.com/Cumulo/demo#main', 'https://github.com/Cumulo/demo.git']) {
    assert.throws(() => buildDraft('project', { ...values, repo }), { field: 'repo' });
  }
  for (const imagen of ['//other.invalid/demo.png', '/assets/../secret.png', 'https://127.0.0.1/secret.png', 'https://example.test/%2e%2e/secret.png', 'https://example.test/img#fragment']) {
    assert.throws(() => buildDraft('project', { ...values, imagen }), { field: 'imagen' });
  }
  assert.throws(() => buildDraft('project', { ...values, orden: '10001' }), { field: 'orden' });
});

test('preview-ready is scoped to the live iframe window and exact non-opaque origin', () => {
  const source = {};
  const origin = 'https://cumulo.example';
  const event = { origin, source, data: { type: 'cumulo:preview-ready' } };
  assert.equal(previewReady(event, source, origin), true);
  assert.equal(previewReady(event, {}, origin), false);
  assert.equal(previewReady({ ...event, origin: `${origin}.evil` }, source, origin), false);
  assert.equal(previewReady({ ...event, origin: 'null' }, source, 'null'), false);
  assert.equal(previewReady({ ...event, data: null }, source, origin), false);
});

test('live preview renders unsaved content independently of save-only fields', () => {
  const event = { title: 'Taller de prueba', start: '2026-12-17T18:00', end: '2026-12-17T20:45', luma: 'evt-Fixture', image: 'https://example.test/private.png' };
  const { data, now, warning } = buildPreview('event', event, 'past');
  assert.equal(data.title, event.title);
  assert.equal(now, Date.parse('2026-12-18T00:45:01Z'));
  assert.match(warning, /lugar/);
  assert.equal(data.image, undefined);
  assert.equal(buildPreview('event', event, 'actual').now, null);
  assert.throws(() => buildPreview('event', { ...event, start: '' }, 'actual'), { field: 'start' });
  assert.throws(() => buildDraft('event', event), { field: 'location' });

  const repo = { nombre: 'Demo', descripcion: 'Descripción', repo: 'https://github.com/demo/repo', orden: '', imagen: 'https://example.test/private.png' };
  assert.equal(buildPreview('project', repo).data.imagen, null);
  assert.equal(buildPreview('project', { ...repo, imagen: '/assets/demo.png' }).data.imagen, '/assets/demo.png');
  assert.throws(() => buildPreview('project', { ...repo, repo: '' }), { field: 'repo' });
  assert.throws(() => buildDraft('project', repo), { field: 'orden' });
});
