import { Clock, Trash2, Undo2 } from 'lucide-react';
import type { Dictionary } from '../i18n';
import { formatTime, formatVND } from '../lib/format';
import type { Player, RoundEntry, TienLenTable } from '../types';

interface HistoryViewProps {
  players: Player[];
  rounds: RoundEntry[];
  tables?: TienLenTable[];
  readOnly?: boolean;
  t: Dictionary;
  onUndoLast: () => void;
  onDeleteRound: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryView({
  players,
  rounds,
  tables = [],
  readOnly = false,
  t,
  onUndoLast,
  onDeleteRound,
  onClearAll,
}: HistoryViewProps) {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const tableMap = new Map(tables.map((tbl) => [tbl.id, tbl]));
  const reversed = [...rounds].reverse();

  if (rounds.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
        <Clock className="mx-auto mb-2 h-8 w-8 text-stone-300" />
        <p className="whitespace-pre-line text-sm font-medium text-stone-500">
          {t.history.empty}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
          {t.roundsCount(rounds.length)}
        </span>
        {!readOnly && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onUndoLast}
              className="flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-200 active:scale-95"
            >
              <Undo2 className="h-3.5 w-3.5" />
              {t.undo}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t.history.clearAllConfirm)) {
                  onClearAll();
                }
              }}
              className="rounded-xl bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-stone-500 transition hover:bg-red-50 hover:text-red-700"
            >
              {t.history.clearAll}
            </button>
          </div>
        )}
      </div>

      <ul className="space-y-2">
        {reversed.map((round, revIdx) => {
          const roundNum = rounds.length - revIdx;
          return (
            <li
              key={round.id}
              className="rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-xs"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-extrabold text-stone-600">
                      #{roundNum}
                    </span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        round.mode === 'tienlen'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {round.mode === 'tienlen' ? 'TL' : 'XĐ'}
                    </span>
                    {round.meta?.tableId && (
                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200/70">
                        {tableMap.get(round.meta.tableId)?.name ?? 'Bàn'}
                        {round.meta.tableRoundNumber
                          ? ` · ${round.meta.tableRoundNumber}/${
                              tableMap.get(round.meta.tableId)?.maxRounds ?? 15
                            }`
                          : ''}
                      </span>
                    )}
                    <span className="text-[11px] font-medium text-stone-400">
                      {formatTime(round.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-bold text-stone-800">
                    {round.summary}
                  </p>
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t.history.deleteConfirm)) {
                        onDeleteRound(round.id);
                      }
                    }}
                    className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                    aria-label={t.history.deleteBtn}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Object.entries(round.deltas).map(([playerId, delta]) => {
                  if (delta === 0) return null;
                  const player = playerMap.get(playerId);
                  if (!player) return null;
                  return (
                    <span
                      key={playerId}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${
                        delta > 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      <span className="text-stone-700">{player.name}</span>
                      <span>{formatVND(delta, true)}</span>
                    </span>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
