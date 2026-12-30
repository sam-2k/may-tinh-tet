import type { Session } from '../types';
import { getOrCreateCreatorId } from './storage';

const API_BASE = '/api/sessions';

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    'X-Creator-Id': getOrCreateCreatorId(),
    ...extra,
  };
}

export async function fetchSessionsFromDb(): Promise<Session[]> {
  const res = await fetch(API_BASE, {
    method: 'GET',
    headers: authHeaders({ Accept: 'application/json' }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `HTTP ${res.status}`);
  }
  const data = (await res.json()) as { sessions?: Session[] };
  return Array.isArray(data.sessions) ? data.sessions : [];
}

export async function saveSessionToDb(session: Session): Promise<void> {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(session),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `HTTP ${res.status}`);
  }
}

export async function deleteSessionFromDb(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `HTTP ${res.status}`);
  }
}
