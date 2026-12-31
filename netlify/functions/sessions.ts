import { createHash } from 'node:crypto';
import { getDb, jsonResponse } from './_db';
import type { Client, InStatement } from '@libsql/client';

let schemaEnsured = false;

async function ensureCreatorColumn(db: Client): Promise<void> {
  if (schemaEnsured) return;
  const info = await db.execute('PRAGMA table_info(sessions)');
  const columnNames = new Set(info.rows.map((row) => String(row.name)));
  if (!columnNames.has('creator_id')) {
    await db.execute('ALTER TABLE sessions ADD COLUMN creator_id TEXT');
  }
  if (!columnNames.has('tien_len_tables')) {
    await db.execute('ALTER TABLE sessions ADD COLUMN tien_len_tables TEXT');
  }
  if (!columnNames.has('active_tien_len_table_id')) {
    await db.execute('ALTER TABLE sessions ADD COLUMN active_tien_len_table_id TEXT');
  }
  schemaEnsured = true;
}

function hashCreatorId(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

function getCallerCreatorHash(req: Request): string | null {
  const raw = req.headers.get('x-creator-id')?.trim();
  if (!raw) return null;
  return hashCreatorId(raw);
}

interface PlayerPayload {
  id: string;
  name: string;
  color: string;
}

interface RoundPayload {
  id: string;
  timestamp: number;
  mode: 'tienlen' | 'xidach';
  summary: string;
  deltas: Record<string, number>;
  meta?: Record<string, unknown>;
}

interface TienLenTablePayload {
  id: string;
  name: string;
  playerIds: string[];
  maxRounds: number;
  createdAt: number;
}

interface SessionPayload {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  players: PlayerPayload[];
  rounds: RoundPayload[];
  gameMode: 'tienlen' | 'xidach';
  baseBet: number;
  dealerId: string | null;
  paidTransferIds: string[];
  tienLenPayouts: Record<number, number[]>;
  tienLenTables?: TienLenTablePayload[];
  activeTienLenTableId?: string | null;
  isOwner?: boolean;
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function handleGet(req: Request): Promise<Response> {
  const db = getDb();
  await ensureCreatorColumn(db);
  const callerHash = getCallerCreatorHash(req);

  const [sessionsRes, playersRes, roundsRes, paidRes] = await Promise.all([
    db.execute('SELECT * FROM sessions ORDER BY updated_at DESC'),
    db.execute('SELECT * FROM players ORDER BY session_id, sort_order ASC'),
    db.execute('SELECT * FROM rounds ORDER BY session_id, timestamp ASC'),
    db.execute('SELECT * FROM paid_transfers ORDER BY session_id, paid_at ASC'),
  ]);

  const playersBySession = new Map<string, PlayerPayload[]>();
  for (const row of playersRes.rows) {
    const sid = String(row.session_id);
    const list = playersBySession.get(sid) ?? [];
    list.push({
      id: String(row.id),
      name: String(row.name),
      color: String(row.color),
    });
    playersBySession.set(sid, list);
  }

  const roundsBySession = new Map<string, RoundPayload[]>();
  for (const row of roundsRes.rows) {
    const sid = String(row.session_id);
    const list = roundsBySession.get(sid) ?? [];
    list.push({
      id: String(row.id),
      timestamp: Number(row.timestamp),
      mode: row.mode === 'xidach' ? 'xidach' : 'tienlen',
      summary: String(row.summary),
      deltas: safeParseJson<Record<string, number>>(row.deltas, {}),
      meta: row.meta
        ? safeParseJson<Record<string, unknown> | undefined>(row.meta, undefined)
        : undefined,
    });
    roundsBySession.set(sid, list);
  }

  const paidBySession = new Map<string, string[]>();
  for (const row of paidRes.rows) {
    const sid = String(row.session_id);
    const list = paidBySession.get(sid) ?? [];
    list.push(String(row.transfer_id));
    paidBySession.set(sid, list);
  }

  const sessions: SessionPayload[] = sessionsRes.rows.map((row) => {
    const id = String(row.id);
    const storedCreatorId = row.creator_id ? String(row.creator_id) : null;
    const isOwner = !storedCreatorId || (callerHash !== null && storedCreatorId === callerHash);
    return {
      id,
      name: String(row.name),
      createdAt: Number(row.created_at),
      updatedAt: Number(row.updated_at),
      gameMode: row.game_mode === 'xidach' ? 'xidach' : 'tienlen',
      baseBet: Number(row.base_bet),
      dealerId: row.dealer_id ? String(row.dealer_id) : null,
      tienLenPayouts: safeParseJson<Record<number, number[]>>(row.tien_len_payouts, {}),
      tienLenTables: safeParseJson<TienLenTablePayload[]>(row.tien_len_tables, []),
      activeTienLenTableId: row.active_tien_len_table_id
        ? String(row.active_tien_len_table_id)
        : null,
      players: playersBySession.get(id) ?? [],
      rounds: roundsBySession.get(id) ?? [],
      paidTransferIds: paidBySession.get(id) ?? [],
      isOwner,
    };
  });

  return jsonResponse({ sessions });
}

async function handlePost(req: Request): Promise<Response> {
  const callerHash = getCallerCreatorHash(req);
  if (!callerHash) {
    return jsonResponse({ error: 'Missing creator identifier' }, 401);
  }

  const payload = (await req.json()) as SessionPayload;

  if (!payload || typeof payload.id !== 'string' || typeof payload.name !== 'string') {
    return jsonResponse({ error: 'Invalid session payload' }, 400);
  }

  const db = getDb();
  await ensureCreatorColumn(db);

  const existing = await db.execute({
    sql: 'SELECT creator_id FROM sessions WHERE id = ?',
    args: [payload.id],
  });
  if (existing.rows.length > 0) {
    const storedCreatorId = existing.rows[0].creator_id
      ? String(existing.rows[0].creator_id)
      : null;
    if (storedCreatorId && storedCreatorId !== callerHash) {
      return jsonResponse({ error: 'Only the creator can update this session' }, 403);
    }
  }

  const now = Date.now();
  const statements: InStatement[] = [
    { sql: 'PRAGMA foreign_keys = ON', args: [] },
    {
      sql: `INSERT INTO sessions (id, name, game_mode, base_bet, dealer_id, tien_len_payouts, tien_len_tables, active_tien_len_table_id, creator_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              game_mode = excluded.game_mode,
              base_bet = excluded.base_bet,
              dealer_id = excluded.dealer_id,
              tien_len_payouts = excluded.tien_len_payouts,
              tien_len_tables = excluded.tien_len_tables,
              active_tien_len_table_id = excluded.active_tien_len_table_id,
              creator_id = COALESCE(sessions.creator_id, excluded.creator_id),
              updated_at = excluded.updated_at`,
      args: [
        payload.id,
        payload.name,
        payload.gameMode === 'xidach' ? 'xidach' : 'tienlen',
        Math.round(payload.baseBet || 10000),
        payload.dealerId ?? null,
        JSON.stringify(payload.tienLenPayouts ?? {}),
        JSON.stringify(payload.tienLenTables ?? []),
        payload.activeTienLenTableId ?? null,
        callerHash,
        Number(payload.createdAt || now),
        Number(payload.updatedAt || now),
      ],
    },
    { sql: 'DELETE FROM players WHERE session_id = ?', args: [payload.id] },
    { sql: 'DELETE FROM rounds WHERE session_id = ?', args: [payload.id] },
    { sql: 'DELETE FROM paid_transfers WHERE session_id = ?', args: [payload.id] },
  ];

  for (let i = 0; i < (payload.players ?? []).length; i++) {
    const p = payload.players[i];
    statements.push({
      sql: `INSERT INTO players (session_id, id, name, color, sort_order)
            VALUES (?, ?, ?, ?, ?)`,
      args: [payload.id, p.id, p.name, p.color, i],
    });
  }

  for (const r of payload.rounds ?? []) {
    statements.push({
      sql: `INSERT INTO rounds (id, session_id, timestamp, mode, summary, deltas, meta)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        r.id,
        payload.id,
        Number(r.timestamp || now),
        r.mode === 'xidach' ? 'xidach' : 'tienlen',
        r.summary,
        JSON.stringify(r.deltas ?? {}),
        r.meta ? JSON.stringify(r.meta) : null,
      ],
    });
  }

  for (const transferId of payload.paidTransferIds ?? []) {
    statements.push({
      sql: `INSERT INTO paid_transfers (session_id, transfer_id, paid_at)
            VALUES (?, ?, ?)`,
      args: [payload.id, transferId, now],
    });
  }

  await db.batch(statements, 'write');

  return jsonResponse({
    ok: true,
    id: payload.id,
    updatedAt: Number(payload.updatedAt || now),
    isOwner: true,
  });
}

async function handleDelete(req: Request): Promise<Response> {
  const callerHash = getCallerCreatorHash(req);
  if (!callerHash) {
    return jsonResponse({ error: 'Missing creator identifier' }, 401);
  }

  const url = new URL(req.url);
  const id = url.searchParams.get('id');

  if (!id) {
    return jsonResponse({ error: 'Missing session id query parameter' }, 400);
  }

  const db = getDb();
  await ensureCreatorColumn(db);

  const existing = await db.execute({
    sql: 'SELECT creator_id FROM sessions WHERE id = ?',
    args: [id],
  });
  if (existing.rows.length > 0) {
    const storedCreatorId = existing.rows[0].creator_id
      ? String(existing.rows[0].creator_id)
      : null;
    if (storedCreatorId && storedCreatorId !== callerHash) {
      return jsonResponse({ error: 'Only the creator can delete this session' }, 403);
    }
  }

  await db.batch(
    [
      { sql: 'PRAGMA foreign_keys = ON', args: [] },
      { sql: 'DELETE FROM sessions WHERE id = ?', args: [id] },
    ],
    'write'
  );

  return jsonResponse({ ok: true, id });
}

export default async (req: Request): Promise<Response> => {
  try {
    if (req.method === 'GET') return await handleGet(req);
    if (req.method === 'POST' || req.method === 'PUT') return await handlePost(req);
    if (req.method === 'DELETE') return await handleDelete(req);
    return jsonResponse({ error: 'Method not allowed' }, 405);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database error';
    console.error('[/api/sessions]', err);
    return jsonResponse({ error: message }, 500);
  }
};

export const config = {
  path: '/api/sessions',
};
