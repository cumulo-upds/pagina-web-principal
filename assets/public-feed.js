(function (root) {
  'use strict';
  const ttl = 15 * 60 * 1000;
  const valid = data => data && ['events', 'past', 'projects'].every(k =>
    Array.isArray(data[k]) && data[k].every(item => item && typeof item === 'object' && !Array.isArray(item)));

  async function load(config, fetcher, storage, now = Date.now, timeout = 10000) {
    if (!config?.url || !config?.key) return { state: 'unavailable' };
    const namespace = `cumulo:public-feed:v1:${config.url}`;
    const remove = () => { try { storage?.removeItem(namespace); } catch {} };
    try {
      const response = await fetcher(`${config.url.replace(/\/+$/, '')}/rest/rpc/public_feed`, {
        method: 'POST', headers: { apikey: config.key, 'Content-Type': 'application/json' },
        body: '{}', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(timeout)
      });
      if (!response.ok && response.status < 500 && ![408, 429].includes(response.status)) {
        remove();
        return { state: 'unavailable' };
      }
      if (!response.ok) throw new Error('Public feed unavailable');
      const data = await response.json();
      if (!valid(data)) throw new Error('Invalid public feed');
      try { storage?.setItem(namespace, JSON.stringify({ data, fetchedAt: now() })); } catch {}
      return { state: 'live', data };
    } catch {
      try {
        const cached = JSON.parse(storage?.getItem(namespace));
        const age = now() - cached?.fetchedAt;
        if (age >= 0 && age < ttl && valid(cached.data)) return { ...cached, state: 'cached' };
      } catch {}
      remove();
      return { state: 'unavailable' };
    }
  }

  if (typeof module === 'object') module.exports = { load };
  else root.CumuloPublicFeed = { load };
})(globalThis);
