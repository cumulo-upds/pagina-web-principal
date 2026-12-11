const { cpSync, mkdirSync, rmSync } = require('node:fs');
const { join } = require('node:path');

const output = join(__dirname, 'dist');
const publicPaths = ['index.html', '404.html', 'events.json', 'assets'];

rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const path of publicPaths) {
  cpSync(join(__dirname, path), join(output, path), { recursive: true });
}
