import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const source = JSON.parse(await readFile(new URL('../events.json', import.meta.url), 'utf8'));
const now = new Date().toISOString();
const items = [...source.events, ...source.past].map(event => {
  const hex = createHash('sha256').update(`cumulo:legacy:event:${event.id}`).digest('hex');
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
  const lumaId = event.luma?.match(/https:\/\/(?:luma\.com|lu\.ma)\/event\/(evt-[A-Za-z0-9]+)["']/)?.[1];
  if (!event.id || !lumaId) throw new Error('Revisa el ID y enlace de Luma del evento de migración.');
  return { id, kind: 'event', version: 1, updated_at: now, published: null, data: {
    title: event.title, description: event.description, start: event.start, end: event.end,
    location: event.location, online: false, lumaId, url: `https://luma.com/event/${lumaId}`, mode: 'embed',
    instructions: 'Instala Kiro e inicia sesión 24h antes desde casa.'
  } };
});
process.stdout.write(JSON.stringify({ format_version: 1, exported_at: now, items }, null, 2) + '\n');
