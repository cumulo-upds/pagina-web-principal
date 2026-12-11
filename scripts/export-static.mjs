import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { assets } from './public-assets.mjs';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Uso: npm run export:static -- feed-publico.json carpeta-nueva');
const file = JSON.parse(await readFile(input, 'utf8'));
const snapshot = file?.format_version === 1 && !Object.hasOwn(file, 'items') ? file.feed : file;
const keys = {
  events: ['id', 'title', 'description', 'start', 'end', 'location', 'online', 'instructions', 'image', 'resourcesUrl', 'showcaseUrl', 'lumaId', 'url', 'mode'],
  projects: ['id', 'nombre', 'descripcion', 'repo', 'imagen', 'orden']
};
if (!snapshot || snapshot.format_version || !['events', 'past', 'projects'].every(key => Array.isArray(snapshot[key]))) {
  throw new Error('Usa solo el resultado público de public_feed(), no una copia privada.');
}
const publicData = Object.fromEntries(['events', 'past', 'projects'].map(key => [key, snapshot[key].map(item =>
  Object.fromEntries(keys[key === 'past' ? 'events' : key].filter(field => {
    const value = item[field];
    return value !== undefined && (value === null || ['string', 'boolean', 'number'].includes(typeof value));
  }).map(field => [field, item[field]])))]));
await mkdir(output);
await mkdir(join(output, 'assets'));
await Promise.all([...assets.map(name => `assets/${name}`), 'index.html', '404.html'].map(name => copyFile(name, join(output, name))));
await writeFile(join(output, 'backend-config.js'), `window.CUMULO_PUBLIC_SNAPSHOT = ${JSON.stringify(publicData)};\n`);
