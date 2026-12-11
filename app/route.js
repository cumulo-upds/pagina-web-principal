import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export const dynamic = 'force-static';

export async function GET() {
  return new Response(await readFile(resolve('.cumulo-landing.html')), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}
