import { createClient, type Client } from '@libsql/client';

let cachedClient: Client | null = null;

export function getDb(): Client {
  if (cachedClient) return cachedClient;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url) {
    throw new Error(
      'Missing TURSO_DATABASE_URL environment variable. Connect the Turso extension in Netlify.'
    );
  }

  cachedClient = createClient({
    url,
    authToken,
  });

  return cachedClient;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
