export type Lang = 'vi' | 'en';

export type GameMode = 'tienlen' | 'xidach';

export type TabView = 'play' | 'history' | 'settle' | 'players';

export interface Player {
  id: string;
  name: string;
  color: string;
}

export interface TienLenTable {
  id: string;
  name: string;
  playerIds: string[]; // exactly 4 player IDs
  maxRounds: number;
  createdAt: number;
}

export interface RoundEntry {
  id: string;
  timestamp: number;
  mode: GameMode;
  summary: string;
  deltas: Record<string, number>; // exact VND, positive = win, negative = lose
  meta?: {
    baseBet?: number;
    dealerId?: string;
    ranks?: string[]; // ordered player IDs 1st -> last
    winnerId?: string; // 1st place or tới trắng winner (leads next round)
    penalties?: PenaltyItem[];
    tableId?: string;
    tableRoundNumber?: number;
  };
}

export interface PenaltyItem {
  id: string;
  fromId: string;
  toId: string;
  amount: number; // exact VND
  label: string;
}

export interface SettlementTransfer {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number; // exact VND
}

export interface Session {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  players: Player[];
  rounds: RoundEntry[];
  gameMode: GameMode;
  baseBet: number; // exact VND
  dealerId: string | null;
  paidTransferIds: string[];
  tienLenPayouts: Record<number, number[]>; // player count -> multiplier list
  tienLenTables?: TienLenTable[];
  activeTienLenTableId?: string | null;
  isOwner?: boolean;
}
