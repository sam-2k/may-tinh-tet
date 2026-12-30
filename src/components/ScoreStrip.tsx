import { Crown } from 'lucide-react';
import type { GameMode, Player } from '../types';
import { formatVND } from '../lib/format';

interface ScoreStripProps {
  players: Player[];
  balances: Record<string, number>;
  gameMode: GameMode;
  dealerId: string | null;
  dealerLabel: string;
}

export function ScoreStrip({
  players,
  balances,
  gameMode,
  dealerId,
  dealerLabel,
}: ScoreStripProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pt-2.5 pb-1 no-scrollbar">
      {players.map((p) => {
        const bal = balances[p.id] ?? 0;
        const isDealer = gameMode === 'xidach' && p.id === dealerId;
        const colorClass =
          bal > 0
            ? 'text-emerald-700'
            : bal < 0
              ? 'text-red-700'
              : 'text-stone-500';

        return (
          <div
            key={p.id}
            className={`relative flex min-w-[78px] flex-1 flex-col items-center rounded-2xl border px-2.5 py-2 transition ${
              isDealer
                ? 'border-amber-400 bg-amber-50/90 shadow-xs'
                : 'border-stone-200/80 bg-white shadow-xs'
            }`}
          >
            {isDealer && (
              <span className="absolute -top-2 flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-xs">
                <Crown className="h-2.5 w-2.5" />
                {dealerLabel}
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: p.color }}
              >
                {p.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[68px] truncate text-xs font-semibold text-stone-800">
                {p.name}
              </span>
            </div>
            <span className={`mt-1 text-sm font-extrabold tabular-nums ${colorClass}`}>
              {formatVND(bal, true)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
