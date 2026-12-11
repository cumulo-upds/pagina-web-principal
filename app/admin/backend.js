import { createClient } from '@aws-amplifygen3/backend-client-js';

let backend;

export function getBackend() {
  const url = process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL;
  const key = process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_KEY;
  if (typeof window === 'undefined' || !url || !key) return null;
  return backend ??= createClient(url, key, {
    auth: { authMode: 'token', sessionStore: 'memory', crossTabSync: false, locale: 'es' },
    db: { timeout: 15000, retry: false },
  });
}

export async function readResult(request) {
  const { data, error, status } = await request;
  if (error) throw Object.assign(new Error(error.message), { code: error.code, status: status ?? error.status });
  return data;
}
