const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('../assets/public-feed.js');

const config = { url: 'https://backend.example.com', key: 'public' };
const empty = { events: [], past: [], projects: [] };
const data = { ...empty, projects: [{ id: 'project' }] };
const ok = data => async () => Response.json(data);
const error = status => async () => new Response(null, { status });
const offline = async () => { throw new TypeError('offline'); };

function fixture() {
  const entries = new Map();
  const storage = { setItem: entries.set.bind(entries), getItem: entries.get.bind(entries), removeItem: entries.delete.bind(entries) };
  return (fetcher, stamp = 0, timeout) => load(config, fetcher, storage, () => stamp, timeout);
}

test('one anonymous RPC and an empty live response overwrite any old snapshot', async () => {
  const read = fixture();
  let calls = 0;
  await read(async (url, options) => {
    calls++;
    assert.equal(url, config.url + '/rest/rpc/public_feed');
    assert.equal(options.headers.apikey, config.key);
    assert.equal(options.credentials, 'omit');
    assert.equal(options.method, 'POST');
    return Response.json(data);
  });
  assert.equal(calls, 1);
  assert.deepEqual(await read(ok(empty), 10), { state: 'live', data: empty });
  assert.deepEqual((await read(error(503), 20)).data, empty);
});

test('only transient failure can reuse a copy younger than fifteen minutes', async () => {
  const read = fixture();
  assert.equal((await read(offline)).state, 'unavailable');
  await read(ok(data));
  assert.deepEqual(await read(error(503), 899999), { state: 'cached', data, fetchedAt: 0 });
  assert.equal((await read(offline, 900000)).state, 'unavailable');
  await read(ok(data));
  assert.equal((await read(error(403), 10)).state, 'unavailable');
  assert.equal((await read(offline, 20)).state, 'unavailable');
});

test('a slow request is aborted rather than blocking the landing page', async () => {
  const read = fixture();
  const keepProcessAlive = setTimeout(() => {}, 100);
  try {
    const result = await read((_url, { signal }) => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }), 0, 5);
    assert.equal(result.state, 'unavailable');
  } finally {
    clearTimeout(keepProcessAlive);
  }
});
