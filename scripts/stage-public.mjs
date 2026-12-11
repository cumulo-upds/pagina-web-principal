import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import nextEnv from '@next/env';
import { assets } from './public-assets.mjs';

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production' && process.argv.includes('--dev'));

const url = process.env.AMPLIFY_BACKEND_URL;
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
if (Boolean(url) !== Boolean(key)) throw new Error('Configure the backend URL and publishable key together.');
if (url) {
  const endpoint = new URL(url);
  if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
      (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname)))) {
    throw new Error('Invalid Amplify backend URL.');
  }
}

await mkdir('public/assets', { recursive: true });
for (const [dir, files, subdir] of [['public', ['backend-config.js'], 'assets'], ['public/assets', assets]]) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!(entry.isFile() && files.includes(entry.name)) && !(entry.isDirectory() && entry.name === subdir)) {
      throw new Error(`Unexpected public build input: ${dir}/${entry.name}`);
    }
  }
}
await Promise.all(assets.map(name => copyFile(`assets/${name}`, `public/assets/${name}`)));
await writeFile('public/backend-config.js', `window.CUMULO_BACKEND = ${JSON.stringify(url ? { url, key } : null)};\n`);

// Stage the exact landing HTML as build input; it is served by a static route, not SSR.
await writeFile('.cumulo-landing.html', await readFile('index.html'));
