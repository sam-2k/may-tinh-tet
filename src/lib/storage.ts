import { DEFAULT_TIENLEN_MULTIPLIERS, PLAYER_COLORS } from '../i18n';
import type { Lang, Player, Session } from '../types';
import { generateId } from './format';

const STORAGE_KEY = 'may-tinh-tet-state-v1';
const CREATOR_ID_KEY = 'may-tinh-tet-creator-id-v1';

export function getOrCreateCreatorId(): string {
  try {
    const existing = localStorage.getItem(CREATOR_ID_KEY);
    if (existing && existing.trim()) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${generateId()}-${generateId()}-${Date.now().toString(36)}`;
    localStorage.setItem(CREATOR_ID_KEY, generated);
    return generated;
  } catch {
    return `${generateId()}-${generateId()}`;
  }
}

export interface AppState {
  lang: Lang;
  activeSessionId: string;
  sessions: Session[];
}

export function createDefaultPlayers(): Player[] {
  return [
    { id: generateId(), name: 'An', color: PLAYER_COLORS[0] },
    { id: generateId(), name: 'Bình', color: PLAYER_COLORS[1] },
    { id: generateId(), name: 'Chi', color: PLAYER_COLORS[2] },
    { id: generateId(), name: 'Dũng', color: PLAYER_COLORS[3] },
  ];
}

export function createSession(name: string, players?: Player[]): Session {
  const p = players && players.length >= 2 ? players : createDefaultPlayers();
  const now = Date.now();
  return {
    id: generateId(),
    name,
    createdAt: now,
    updatedAt: now,
    players: p,
    rounds: [],
    gameMode: 'tienlen',
    baseBet: 10000,
    dealerId: p[0]?.id ?? null,
    paidTransferIds: [],
    tienLenPayouts: { ...DEFAULT_TIENLEN_MULTIPLIERS },
    tienLenTables: [],
    activeTienLenTableId: null,
    isOwner: true,
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
        return {
          lang: parsed.lang === 'en' ? 'en' : 'vi',
          activeSessionId: parsed.sessions.some((s) => s.id === parsed.activeSessionId)
            ? parsed.activeSessionId
            : parsed.sessions[0].id,
          sessions: parsed.sessions,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }

  const initialSession = createSession('Mùng 1 Tết');
  return {
    lang: 'vi',
    activeSessionId: initialSession.id,
    sessions: [initialSession],
  };
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}
