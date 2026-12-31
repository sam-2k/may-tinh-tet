import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Crown,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { Dictionary } from '../i18n';
import {
  DEFAULT_TIENLEN_MULTIPLIERS,
  TIENLEN_TABLE_MAX_ROUNDS,
  TIENLEN_TABLE_PLAYER_COUNT,
} from '../i18n';
import { formatTime, formatVND, generateId } from '../lib/format';
import type { PenaltyItem, Player, RoundEntry, TienLenTable } from '../types';

interface TienLenEntryProps {
  players: Player[];
  rounds: RoundEntry[];
  tables: TienLenTable[];
  activeTableId: string | null;
  baseBet: number;
  t: Dictionary;
  onCreateTable: (name: string, playerIds: string[]) => void;
  onSelectTable: (tableId: string) => void;
  onDeleteTable: (tableId: string) => void;
  onGoToPlayers: () => void;
  onSaveRound: (round: RoundEntry) => void;
}

const FOUR_PLAYER_MULTIPLIERS = DEFAULT_TIENLEN_MULTIPLIERS[4] ?? [2, 1, -1, -2];

function getNextFirstPlayerId(
  table: TienLenTable,
  tableRounds: RoundEntry[]
): string | null {
  for (let i = tableRounds.length - 1; i >= 0; i--) {
    const meta = tableRounds[i].meta;
    const candidate = meta?.winnerId ?? meta?.ranks?.[0];
    if (candidate && table.playerIds.includes(candidate)) {
      return candidate;
    }
  }
  return table.playerIds[0] ?? null;
}

export function TienLenEntry({
  players,
  rounds,
  tables,
  activeTableId,
  baseBet,
  t,
  onCreateTable,
  onSelectTable,
  onDeleteTable,
  onGoToPlayers,
  onSaveRound,
}: TienLenEntryProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedRoundIndex, setSelectedRoundIndex] = useState<number | null>(null);
  const [tableNameDraft, setTableNameDraft] = useState('');
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>(() =>
    players.length === TIENLEN_TABLE_PLAYER_COUNT ? players.map((p) => p.id) : []
  );

  // Active table round entry state
  const [rankedIds, setRankedIds] = useState<string[]>([]);
  const [toiTrangWinnerId, setToiTrangWinnerId] = useState<string | null>(null);
  const [toiTrangMode, setToiTrangMode] = useState(false);
  const [penalties, setPenalties] = useState<PenaltyItem[]>([]);
  const [showPenaltyForm, setShowPenaltyForm] = useState(false);

  // Penalty form state
  const [fromId, setFromId] = useState<string>('');
  const [toId, setToId] = useState<string>('');
  const [penaltyMult, setPenaltyMult] = useState<number>(1);
  const [penaltyLabel, setPenaltyLabel] = useState<string>(t.tl.presets.heoDen);
  const [customAmountK, setCustomAmountK] = useState<string>('');

  const playerMap = useMemo(
    () => new Map(players.map((p) => [p.id, p])),
    [players]
  );

  const roundsByTable = useMemo(() => {
    const map = new Map<string, RoundEntry[]>();
    for (const r of rounds) {
      const tid = r.meta?.tableId;
      if (!tid) continue;
      const list = map.get(tid) ?? [];
      list.push(r);
      map.set(tid, list);
    }
    return map;
  }, [rounds]);

  const activeTable = useMemo(
    () => tables.find((tbl) => tbl.id === activeTableId) ?? tables[0] ?? null,
    [tables, activeTableId]
  );

  const tablePlayers = useMemo(() => {
    if (!activeTable) return [];
    return activeTable.playerIds
      .map((id) => playerMap.get(id))
      .filter((p): p is Player => Boolean(p));
  }, [activeTable, playerMap]);

  const tableRounds = useMemo(
    () => (activeTable ? roundsByTable.get(activeTable.id) ?? [] : []),
    [activeTable, roundsByTable]
  );

  const maxRounds = activeTable?.maxRounds ?? TIENLEN_TABLE_MAX_ROUNDS;
  const isTableComplete = Boolean(activeTable) && tableRounds.length >= maxRounds;
  const remainingRounds = Math.max(0, maxRounds - tableRounds.length);

  const nextFirstPlayerId = useMemo(
    () => (activeTable ? getNextFirstPlayerId(activeTable, tableRounds) : null),
    [activeTable, tableRounds]
  );

  const nextFirstPlayer = nextFirstPlayerId
    ? playerMap.get(nextFirstPlayerId) ?? null
    : null;

  const tableBalances = useMemo(() => {
    const bal: Record<string, number> = {};
    for (const p of tablePlayers) bal[p.id] = 0;
    for (const r of tableRounds) {
      for (const [pid, delta] of Object.entries(r.deltas)) {
        if (pid in bal) bal[pid] += delta;
      }
    }
    return bal;
  }, [tablePlayers, tableRounds]);

  const tableStandings = useMemo(() => {
    return [...tablePlayers]
      .map((p) => ({ player: p, balance: tableBalances[p.id] ?? 0 }))
      .sort((a, b) => b.balance - a.balance);
  }, [tablePlayers, tableBalances]);

  const validSelectedIds = useMemo(
    () => selectedPlayerIds.filter((id) => playerMap.has(id)),
    [selectedPlayerIds, playerMap]
  );

  const resetRoundForm = () => {
    setRankedIds([]);
    setToiTrangWinnerId(null);
    setToiTrangMode(false);
    setPenalties([]);
    setShowPenaltyForm(false);
    setCustomAmountK('');
  };

  const openCreateForm = () => {
    setTableNameDraft('');
    setSelectedPlayerIds(
      players.length === TIENLEN_TABLE_PLAYER_COUNT ? players.map((p) => p.id) : []
    );
    setShowCreateForm(true);
  };

  const toggleSelectPlayer = (playerId: string) => {
    setSelectedPlayerIds((prev) => {
      const cleaned = prev.filter((id) => playerMap.has(id));
      if (cleaned.includes(playerId)) {
        return cleaned.filter((id) => id !== playerId);
      }
      if (cleaned.length >= TIENLEN_TABLE_PLAYER_COUNT) {
        return cleaned;
      }
      return [...cleaned, playerId];
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validSelectedIds.length !== TIENLEN_TABLE_PLAYER_COUNT) return;
    const defaultName = t.tl.tableNamePlaceholder(tables.length + 1);
    const name = tableNameDraft.trim() || defaultName;
    onCreateTable(name, validSelectedIds);
    setShowCreateForm(false);
    setSelectedRoundIndex(null);
    setTableNameDraft('');
    resetRoundForm();
  };

  const handleSelectTable = (tableId: string) => {
    onSelectTable(tableId);
    setShowCreateForm(false);
    setSelectedRoundIndex(null);
    resetRoundForm();
  };

  const toggleRank = (playerId: string) => {
    if (isTableComplete) return;
    if (toiTrangMode) {
      setToiTrangWinnerId(playerId);
      setRankedIds([]);
      return;
    }
    setToiTrangWinnerId(null);
    setRankedIds((prev) => {
      if (prev.includes(playerId)) {
        return prev.filter((id) => id !== playerId);
      }
      const next = [...prev, playerId];
      // Auto-fill the last remaining seated player for 1 less tap
      if (next.length === tablePlayers.length - 1) {
        const last = tablePlayers.find((p) => !next.includes(p.id));
        if (last) next.push(last.id);
      }
      return next;
    });
  };

  const addPenalty = () => {
    const validFrom = tablePlayers.some((p) => p.id === fromId)
      ? fromId
      : tablePlayers[1]?.id;
    const validTo = tablePlayers.some((p) => p.id === toId)
      ? toId
      : tablePlayers[0]?.id;
    if (!validFrom || !validTo || validFrom === validTo) return;

    const customVal = Number(customAmountK);
    const amount =
      customAmountK.trim() !== '' && Number.isFinite(customVal) && customVal > 0
        ? Math.round(customVal * 1000)
        : baseBet * penaltyMult;

    setPenalties((prev) => [
      ...prev,
      {
        id: generateId(),
        fromId: validFrom,
        toId: validTo,
        amount,
        label: penaltyLabel || t.tl.presets.custom,
      },
    ]);
    setCustomAmountK('');
    setShowPenaltyForm(false);
  };

  const previewDeltas = useMemo(() => {
    const deltas: Record<string, number> = {};
    for (const p of tablePlayers) deltas[p.id] = 0;

    if (toiTrangWinnerId) {
      const winPerPlayer = baseBet * 2;
      for (const p of tablePlayers) {
        if (p.id === toiTrangWinnerId) {
          deltas[p.id] += winPerPlayer * (tablePlayers.length - 1);
        } else {
          deltas[p.id] -= winPerPlayer;
        }
      }
    } else if (rankedIds.length === tablePlayers.length && tablePlayers.length === TIENLEN_TABLE_PLAYER_COUNT) {
      rankedIds.forEach((id, idx) => {
        deltas[id] = (deltas[id] ?? 0) + FOUR_PLAYER_MULTIPLIERS[idx] * baseBet;
      });
    }

    for (const pen of penalties) {
      deltas[pen.fromId] = (deltas[pen.fromId] ?? 0) - pen.amount;
      deltas[pen.toId] = (deltas[pen.toId] ?? 0) + pen.amount;
    }

    return deltas;
  }, [tablePlayers, rankedIds, toiTrangWinnerId, baseBet, penalties]);

  const canSave =
    !isTableComplete &&
    tablePlayers.length === TIENLEN_TABLE_PLAYER_COUNT &&
    (Boolean(toiTrangWinnerId) ||
      rankedIds.length === tablePlayers.length ||
      penalties.length > 0);

  const hasNonZero = Object.values(previewDeltas).some((v) => v !== 0);

  const handleSave = () => {
    if (!activeTable || !canSave || !hasNonZero) return;

    const nameMap = new Map(tablePlayers.map((p) => [p.id, p.name]));
    let summary = '';
    if (toiTrangWinnerId) {
      summary = t.tl.summaryToiTrang(nameMap.get(toiTrangWinnerId) ?? '?');
    } else if (rankedIds.length === tablePlayers.length) {
      const first = nameMap.get(rankedIds[0]) ?? '?';
      const last = nameMap.get(rankedIds[rankedIds.length - 1]) ?? '?';
      summary = t.tl.summaryRank(first, last);
    } else {
      summary = t.tl.penalties;
    }

    if (
      penalties.length > 0 &&
      (toiTrangWinnerId || rankedIds.length === tablePlayers.length)
    ) {
      summary += ` ${t.tl.tablePenaltyCount(penalties.length)}`;
    }

    const winnerId =
      toiTrangWinnerId ??
      (rankedIds.length === tablePlayers.length ? rankedIds[0] : undefined);

    onSaveRound({
      id: generateId(),
      timestamp: Date.now(),
      mode: 'tienlen',
      summary,
      deltas: previewDeltas,
      meta: {
        baseBet,
        ranks: rankedIds.length === tablePlayers.length ? rankedIds : undefined,
        winnerId,
        penalties: penalties.length > 0 ? penalties : undefined,
        tableId: activeTable.id,
        tableRoundNumber: tableRounds.length + 1,
      },
    });

    setSelectedRoundIndex(null);
    resetRoundForm();
  };

  const viewingRound =
    selectedRoundIndex !== null && selectedRoundIndex < tableRounds.length
      ? tableRounds[selectedRoundIndex]
      : null;

  const viewingRoundStarterId =
    activeTable && selectedRoundIndex !== null
      ? getNextFirstPlayerId(activeTable, tableRounds.slice(0, selectedRoundIndex))
      : null;
  const viewingRoundStarter = viewingRoundStarterId
    ? playerMap.get(viewingRoundStarterId) ?? null
    : null;

  // Need at least 4 players in the session to create a Tiến Lên table
  if (players.length < TIENLEN_TABLE_PLAYER_COUNT) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center shadow-xs">
        <Users className="mx-auto mb-2 h-8 w-8 text-red-400" />
        <p className="text-sm font-bold text-stone-700">{t.tl.needFourPlayers}</p>
        <p className="mt-1 text-xs font-semibold text-stone-400">
          {players.length}/{TIENLEN_TABLE_PLAYER_COUNT}
        </p>
        <button
          type="button"
          onClick={onGoToPlayers}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-red-800 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          {t.tl.goToPlayersBtn}
        </button>
      </div>
    );
  }

  const penaltyPresets = [
    { key: 'heoDen', label: t.tl.presets.heoDen, mult: 1 },
    { key: 'heoDo', label: t.tl.presets.heoDo, mult: 2 },
    { key: 'tuQuy', label: t.tl.presets.tuQuy, mult: 2 },
    { key: 'doiThong3', label: t.tl.presets.doiThong3, mult: 1 },
    { key: 'doiThong4', label: t.tl.presets.doiThong4, mult: 2 },
  ];

  const getRankLabel = (idx: number) =>
    t.tl.ranks[idx] ?? t.tl.rankFallback(idx + 1);

  const isCreating = showCreateForm || tables.length === 0 || !activeTable;

  return (
    <div className="space-y-3">
      {/* Table switcher strip */}
      {tables.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {tables.map((tbl) => {
            const tblRounds = roundsByTable.get(tbl.id) ?? [];
            const count = tblRounds.length;
            const done = count >= tbl.maxRounds;
            const isActive = !showCreateForm && activeTable?.id === tbl.id;
            const starterId = getNextFirstPlayerId(tbl, tblRounds);
            const starterName = starterId ? playerMap.get(starterId)?.name : null;
            return (
              <button
                key={tbl.id}
                type="button"
                onClick={() => handleSelectTable(tbl.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
                  isActive
                    ? 'border-red-600 bg-red-700 text-white shadow-xs'
                    : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                }`}
              >
                {done && (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      isActive ? 'text-amber-300' : 'text-emerald-600'
                    }`}
                  />
                )}
                <span className="max-w-28 truncate">{tbl.name}</span>
                {starterName && (
                  <span
                    className={`inline-flex max-w-20 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                      isActive
                        ? 'bg-amber-400/25 text-amber-200'
                        : done
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {done ? (
                      <Crown className="h-2.5 w-2.5 shrink-0" />
                    ) : (
                      <Play className="h-2.5 w-2.5 shrink-0 fill-current" />
                    )}
                    <span className="truncate">{starterName}</span>
                  </span>
                )}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-amber-100'
                      : done
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {count}/{tbl.maxRounds}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={openCreateForm}
            className={`flex shrink-0 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
              showCreateForm
                ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                : 'border-dashed border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            {t.tl.newTable}
          </button>
        </div>
      )}

      {/* Create Table Form */}
      {isCreating ? (
        <form
          onSubmit={handleCreateSubmit}
          className="space-y-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-stone-900">
                {t.tl.createTableTitle}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-stone-500">
                {t.tl.createTableHint(TIENLEN_TABLE_MAX_ROUNDS)}
              </p>
            </div>
            {tables.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                aria-label={t.common.close}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <label className="block text-[11px] font-bold uppercase tracking-wide text-stone-500">
            {t.tl.tableNameLabel}
            <input
              type="text"
              value={tableNameDraft}
              onChange={(e) => setTableNameDraft(e.target.value)}
              placeholder={t.tl.tableNamePlaceholder(tables.length + 1)}
              maxLength={24}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-bold text-stone-900 outline-none focus:border-red-500 focus:bg-white"
            />
          </label>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                {t.tl.selectPlayersLabel}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  validSelectedIds.length === TIENLEN_TABLE_PLAYER_COUNT
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {t.tl.selectedCount(
                  validSelectedIds.length,
                  TIENLEN_TABLE_PLAYER_COUNT
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {players.map((p) => {
                const seatIdx = validSelectedIds.indexOf(p.id);
                const isSelected = seatIdx >= 0;
                const isDisabled =
                  !isSelected && validSelectedIds.length >= TIENLEN_TABLE_PLAYER_COUNT;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => toggleSelectPlayer(p.id)}
                    className={`flex items-center justify-between rounded-2xl border-2 px-3 py-2.5 text-left transition active:scale-[0.98] ${
                      isSelected
                        ? 'border-red-600 bg-red-50'
                        : isDisabled
                          ? 'border-stone-100 bg-stone-50 opacity-45'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                        style={{ backgroundColor: p.color }}
                      >
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate text-sm font-bold text-stone-900">
                        {p.name}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-[11px] font-extrabold text-white">
                        {seatIdx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] font-medium text-stone-500">
              {t.tl.seatingOrderHint}
            </p>
          </div>

          {/* Live Tay trên / Tay dưới preview once 4 players are chosen */}
          {validSelectedIds.length === TIENLEN_TABLE_PLAYER_COUNT && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-amber-900">
                  {t.tl.seatingOrderTitle}
                </span>
              </div>

              {/* Cycle strip: 1 → 2 → 3 → 4 → 1 */}
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] font-bold text-stone-800">
                {validSelectedIds.map((pid, idx) => (
                  <span key={pid} className="inline-flex items-center gap-1">
                    <span className={idx === 0 ? 'text-red-700 font-extrabold' : ''}>
                      {playerMap.get(pid)?.name ?? '?'}
                    </span>
                    <ArrowRight className="h-3 w-3 text-amber-600" />
                  </span>
                ))}
                <span className="text-red-700">
                  {playerMap.get(validSelectedIds[0])?.name ?? '?'}
                </span>
              </div>

              {/* Per-player Tay trên / Tay dưới */}
              <ul className="space-y-1">
                {validSelectedIds.map((pid, idx) => {
                  const p = playerMap.get(pid);
                  const upper = playerMap.get(
                    validSelectedIds[(idx + 3) % TIENLEN_TABLE_PLAYER_COUNT]
                  );
                  const lower = playerMap.get(
                    validSelectedIds[(idx + 1) % TIENLEN_TABLE_PLAYER_COUNT]
                  );
                  return (
                    <li
                      key={pid}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="flex min-w-0 items-center gap-1.5 font-extrabold text-stone-900">
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-black text-red-700">
                          {idx + 1}
                        </span>
                        <span className="truncate">{p?.name ?? '?'}</span>
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-stone-600">
                        {t.tl.upperHand}:{' '}
                        <strong className="text-stone-900">{upper?.name ?? '?'}</strong>
                        {' · '}
                        {t.tl.lowerHand}:{' '}
                        <strong className="text-stone-900">{lower?.name ?? '?'}</strong>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <button
            type="submit"
            disabled={validSelectedIds.length !== TIENLEN_TABLE_PLAYER_COUNT}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-700 to-red-600 px-5 py-3 text-sm font-extrabold text-amber-50 shadow-md shadow-red-900/20 transition active:scale-[0.98] disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            {t.tl.createTableBtn}
          </button>
        </form>
      ) : (
        <>
          {/* Active table progress & 4 seated players */}
          <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-sm font-extrabold text-stone-900">
                    {activeTable.name}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      isTableComplete
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {t.tl.roundProgress(tableRounds.length, maxRounds)}
                  </span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-stone-500">
                  <span>
                    {isTableComplete
                      ? t.tl.tableCompleted
                      : t.tl.roundsLeft(remainingRounds)}
                  </span>
                  {nextFirstPlayer && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 ring-1 ring-amber-200/80">
                      {isTableComplete ? (
                        <Crown className="h-2.5 w-2.5 shrink-0" />
                      ) : (
                        <Play className="h-2.5 w-2.5 shrink-0 fill-current" />
                      )}
                      {isTableComplete ? t.tl.lastWinner : t.tl.goesFirst}:{' '}
                      {nextFirstPlayer.name}
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t.tl.deleteTableConfirm(activeTable.name))) {
                    onDeleteTable(activeTable.id);
                  }
                }}
                className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600"
                aria-label={t.common.delete}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isTableComplete ? 'bg-emerald-500' : 'bg-gradient-to-r from-red-600 to-amber-500'
                }`}
                style={{
                  width: `${Math.min(100, (tableRounds.length / maxRounds) * 100)}%`,
                }}
              />
            </div>

            {/* Seated 4 players + table net score */}
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {tablePlayers.map((p, idx) => {
                const bal = tableBalances[p.id] ?? 0;
                const isFirst = p.id === nextFirstPlayerId && !isTableComplete;
                return (
                  <div
                    key={p.id}
                    className={`relative flex flex-col items-center rounded-xl px-1.5 py-1.5 text-center ${
                      isFirst
                        ? 'bg-amber-50 ring-1 ring-amber-300'
                        : 'bg-stone-50'
                    }`}
                  >
                    <span className="absolute left-1 top-1 text-[9px] font-extrabold text-stone-400">
                      #{idx + 1}
                    </span>
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="mt-1 w-full truncate text-[10px] font-bold text-stone-800">
                      {p.name}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold tabular-nums ${
                        bal > 0
                          ? 'text-emerald-700'
                          : bal < 0
                            ? 'text-red-700'
                            : 'text-stone-400'
                      }`}
                    >
                      {formatVND(bal, true)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Compact seating cycle: P1 → P2 → P3 → P4 → P1 */}
            {tablePlayers.length === TIENLEN_TABLE_PLAYER_COUNT && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1 rounded-xl bg-stone-50/80 px-2 py-1 text-[10px] font-bold text-stone-600">
                {tablePlayers.map((p) => (
                  <span key={p.id} className="inline-flex items-center gap-1">
                    <span
                      className={
                        p.id === nextFirstPlayerId && !isTableComplete
                          ? 'font-extrabold text-amber-700'
                          : ''
                      }
                    >
                      {p.name}
                    </span>
                    <ArrowRight className="h-2.5 w-2.5 text-stone-400" />
                  </span>
                ))}
                <span
                  className={
                    tablePlayers[0].id === nextFirstPlayerId && !isTableComplete
                      ? 'font-extrabold text-amber-700'
                      : ''
                  }
                >
                  {tablePlayers[0].name}
                </span>
              </div>
            )}
          </div>

          {/* 15-round pill tabs */}
          <div className="rounded-2xl border border-stone-200/80 bg-white p-3 shadow-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                {t.tl.roundsNavLabel}
              </span>
              <span className="text-[11px] font-bold tabular-nums text-stone-500">
                {tableRounds.length}/{maxRounds}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: maxRounds }, (_, idx) => {
                const roundData = tableRounds[idx];
                const isDone = Boolean(roundData);
                const isCurrent = !isTableComplete && idx === tableRounds.length;
                const isSelected = viewingRound !== null
                  ? selectedRoundIndex === idx
                  : isCurrent;
                const isFuture = idx > tableRounds.length;
                const winnerId =
                  roundData?.meta?.winnerId ?? roundData?.meta?.ranks?.[0];
                const winner = winnerId ? playerMap.get(winnerId) : undefined;

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isFuture}
                    onClick={() => {
                      if (isDone) {
                        setSelectedRoundIndex(idx);
                      } else if (isCurrent) {
                        setSelectedRoundIndex(null);
                      }
                    }}
                    className={`flex min-h-[42px] flex-col items-center justify-center rounded-2xl border px-1.5 py-1 text-[11px] font-extrabold tabular-nums transition active:scale-95 ${
                      isSelected && isDone
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : isSelected && isCurrent
                          ? 'border-red-700 bg-red-700 text-white shadow-xs'
                          : isDone
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300'
                            : isCurrent
                              ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'cursor-not-allowed border-stone-200/70 bg-stone-50 text-stone-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5 leading-tight">
                      {isDone && (
                        <Check
                          className={`h-2.5 w-2.5 shrink-0 ${
                            isSelected ? 'text-white' : 'text-emerald-600'
                          }`}
                          strokeWidth={3}
                        />
                      )}
                      <span>{t.tl.roundShort(idx + 1)}</span>
                    </span>
                    {winner && (
                      <span
                        className={`mt-0.5 inline-flex max-w-full items-center gap-1 text-[9px] font-bold leading-tight ${
                          isSelected ? 'text-emerald-50' : 'text-stone-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isSelected ? 'ring-1 ring-white/70' : ''
                          }`}
                          style={{ backgroundColor: winner.color }}
                        />
                        <span className="truncate">{winner.name}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {viewingRound && selectedRoundIndex !== null ? (
            /* Completed round detail card */
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-stone-900">
                    {t.tl.roundDetailTitle(selectedRoundIndex + 1, maxRounds)}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-medium text-stone-500">
                    {formatTime(viewingRound.timestamp)}
                    {viewingRoundStarter
                      ? ` · ${t.tl.goesFirst}: ${viewingRoundStarter.name}`
                      : ''}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                  {t.tl.roundShort(selectedRoundIndex + 1)}
                </span>
              </div>

              <p className="rounded-xl bg-stone-50 px-3 py-2 text-xs font-bold text-stone-800">
                {viewingRound.summary}
              </p>

              <div className="space-y-1.5">
                {tablePlayers.map((p) => {
                  const delta = viewingRound.deltas[p.id] ?? 0;
                  const isWinner =
                    (viewingRound.meta?.winnerId ?? viewingRound.meta?.ranks?.[0]) ===
                    p.id;
                  const rankPos = viewingRound.meta?.ranks?.indexOf(p.id) ?? -1;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                        isWinner
                          ? 'border-amber-200 bg-amber-50/70'
                          : 'border-stone-100 bg-stone-50/50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                          style={{ backgroundColor: p.color }}
                        >
                          {p.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="truncate text-sm font-bold text-stone-900">
                          {p.name}
                        </span>
                        {isWinner ? (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900">
                            <Crown className="h-2.5 w-2.5" />
                            {t.tl.lastWinner}
                          </span>
                        ) : rankPos >= 0 ? (
                          <span className="rounded-md bg-stone-200/80 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                            {getRankLabel(rankPos)}
                          </span>
                        ) : null}
                      </div>
                      <span
                        className={`text-sm font-extrabold tabular-nums ${
                          delta > 0
                            ? 'text-emerald-700'
                            : delta < 0
                              ? 'text-red-700'
                              : 'text-stone-400'
                        }`}
                      >
                        {formatVND(delta, true)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {viewingRound.meta?.penalties && viewingRound.meta.penalties.length > 0 && (
                <ul className="space-y-1">
                  {viewingRound.meta.penalties.map((pen) => {
                    const fromName = playerMap.get(pen.fromId)?.name ?? '?';
                    const toName = playerMap.get(pen.toId)?.name ?? '?';
                    return (
                      <li
                        key={pen.id}
                        className="flex items-center justify-between rounded-xl bg-red-50/70 px-3 py-1.5 text-xs"
                      >
                        <span className="font-medium text-stone-800">
                          <strong className="text-red-700">{fromName}</strong> →{' '}
                          <strong className="text-emerald-700">{toName}</strong>{' '}
                          <span className="text-stone-500">({pen.label})</span>
                        </span>
                        <span className="font-extrabold tabular-nums text-red-700">
                          {formatVND(pen.amount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}

              <button
                type="button"
                onClick={() => setSelectedRoundIndex(null)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-700 to-red-600 px-5 py-3 text-sm font-extrabold text-amber-50 shadow-md shadow-red-900/20 transition active:scale-[0.98]"
              >
                {isTableComplete
                  ? t.tl.tableCompleted
                  : t.tl.backToCurrentRound(tableRounds.length + 1)}
              </button>
            </div>
          ) : isTableComplete ? (
            /* Table Complete summary card */
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50/80 to-white p-4 shadow-xs">
              <div className="text-center">
                <Trophy className="mx-auto mb-1.5 h-8 w-8 text-amber-500" />
                <h3 className="text-base font-black text-stone-900">
                  {t.tl.tableCompleted}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-stone-600">
                  {t.tl.tableCompletedDesc(maxRounds)}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                  {t.tl.tableStandings}
                </p>
                {tableStandings.map((item, idx) => (
                  <div
                    key={item.player.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                      idx === 0
                        ? 'border-amber-300 bg-amber-50'
                        : 'border-stone-200/80 bg-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`w-6 text-xs font-extrabold ${
                          idx === 0 ? 'text-amber-700' : 'text-stone-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: item.player.color }}
                      >
                        {item.player.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate text-sm font-bold text-stone-900">
                        {item.player.name}
                      </span>
                    </div>
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        item.balance > 0
                          ? 'text-emerald-700'
                          : item.balance < 0
                            ? 'text-red-700'
                            : 'text-stone-500'
                      }`}
                    >
                      {formatVND(item.balance, true)}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={openCreateForm}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-700 to-red-600 px-5 py-3 text-sm font-extrabold text-amber-50 shadow-md shadow-red-900/20 transition active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" />
                {t.tl.startNewTable}
              </button>
            </div>
          ) : (
            <>
              {/* Tap-to-rank card (4 seated players only) */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-xs">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-700">
                      {toiTrangMode ? t.tl.toiTrangHint : t.tl.rankInstruction}
                    </p>
                    {nextFirstPlayer && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700">
                        <Play className="h-2.5 w-2.5 fill-current" />
                        {t.tl.goesFirst}: {nextFirstPlayer.name}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !toiTrangMode;
                      setToiTrangMode(next);
                      setRankedIds([]);
                      setToiTrangWinnerId(null);
                    }}
                    className={`flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                      toiTrangMode
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'border border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {t.tl.toiTrangBtn}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {tablePlayers.map((p) => {
                    const rankIdx = rankedIds.indexOf(p.id);
                    const isToiTrangWinner = toiTrangWinnerId === p.id;
                    const mult = rankIdx >= 0 ? FOUR_PLAYER_MULTIPLIERS[rankIdx] : 0;

                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleRank(p.id)}
                        className={`relative flex items-center justify-between rounded-2xl border-2 px-3 py-3.5 text-left transition active:scale-[0.98] ${
                          isToiTrangWinner
                            ? 'border-amber-500 bg-amber-50'
                            : rankIdx === 0
                              ? 'border-emerald-500 bg-emerald-50'
                              : rankIdx === tablePlayers.length - 1
                                ? 'border-red-500 bg-red-50'
                                : rankIdx >= 0
                                  ? 'border-stone-400 bg-stone-50'
                                  : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                            style={{ backgroundColor: p.color }}
                          >
                            {p.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-bold text-stone-900">
                              {p.name}
                            </span>
                            {p.id === nextFirstPlayerId && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-700">
                                <Play className="h-2 w-2 fill-current" />
                                {t.tl.goesFirstBadge}
                              </span>
                            )}
                          </div>
                        </div>

                        {isToiTrangWinner ? (
                          <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-[11px] font-extrabold text-white">
                            ×2 ALL
                          </span>
                        ) : rankIdx >= 0 ? (
                          <div className="flex flex-col items-end">
                            <span
                              className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                                rankIdx === 0
                                  ? 'bg-emerald-600 text-white'
                                  : rankIdx === tablePlayers.length - 1
                                    ? 'bg-red-600 text-white'
                                    : 'bg-stone-700 text-white'
                              }`}
                            >
                              {getRankLabel(rankIdx)}
                            </span>
                            <span
                              className={`mt-0.5 text-[11px] font-bold tabular-nums ${
                                mult > 0
                                  ? 'text-emerald-700'
                                  : mult < 0
                                    ? 'text-red-700'
                                    : 'text-stone-500'
                              }`}
                            >
                              {formatVND(mult * baseBet, true)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-stone-300">
                            #{rankedIds.length + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Penalties / Chặt heo */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                    {t.tl.penalties}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!showPenaltyForm) {
                        setFromId(tablePlayers[1]?.id ?? tablePlayers[0]?.id ?? '');
                        setToId(tablePlayers[0]?.id ?? '');
                      }
                      setShowPenaltyForm((s) => !s);
                    }}
                    className="flex items-center gap-1 rounded-xl bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100 active:scale-95"
                  >
                    {showPenaltyForm ? (
                      <X className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    {t.tl.addPenalty}
                  </button>
                </div>

                {showPenaltyForm && (
                  <div className="mt-3 space-y-2.5 rounded-xl bg-stone-50 p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {penaltyPresets.map((preset) => {
                        const active =
                          penaltyLabel === preset.label && customAmountK === '';
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => {
                              setPenaltyLabel(preset.label);
                              setPenaltyMult(preset.mult);
                              setCustomAmountK('');
                            }}
                            className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                              active
                                ? 'bg-red-700 text-white'
                                : 'border border-stone-200 bg-white text-stone-700'
                            }`}
                          >
                            {preset.label} ({formatVND(baseBet * preset.mult)})
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] font-semibold text-stone-600">
                        {t.tl.from}
                        <select
                          value={fromId}
                          onChange={(e) => setFromId(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-bold text-stone-900"
                        >
                          {tablePlayers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-[11px] font-semibold text-stone-600">
                        {t.tl.to}
                        <select
                          value={toId}
                          onChange={(e) => setToId(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-bold text-stone-900"
                        >
                          {tablePlayers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex items-end gap-2">
                      <label className="flex-1 text-[11px] font-semibold text-stone-600">
                        {t.tl.amount} (k VND)
                        <input
                          type="number"
                          inputMode="decimal"
                          value={customAmountK}
                          onChange={(e) => setCustomAmountK(e.target.value)}
                          placeholder={`${(baseBet * penaltyMult) / 1000}`}
                          className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-bold text-stone-900"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={addPenalty}
                        disabled={fromId === toId}
                        className="rounded-xl bg-red-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-red-800 disabled:opacity-40"
                      >
                        {t.common.confirm}
                      </button>
                    </div>
                  </div>
                )}

                {penalties.length > 0 && (
                  <ul className="mt-2.5 space-y-1.5">
                    {penalties.map((pen) => {
                      const fromName =
                        tablePlayers.find((p) => p.id === pen.fromId)?.name ?? '?';
                      const toName =
                        tablePlayers.find((p) => p.id === pen.toId)?.name ?? '?';
                      return (
                        <li
                          key={pen.id}
                          className="flex items-center justify-between rounded-xl bg-red-50/70 px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-stone-800">
                            <strong className="text-red-700">{fromName}</strong> →{' '}
                            <strong className="text-emerald-700">{toName}</strong>{' '}
                            <span className="text-stone-500">({pen.label})</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold tabular-nums text-red-700">
                              {formatVND(pen.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setPenalties((prev) =>
                                  prev.filter((item) => item.id !== pen.id)
                                )
                              }
                              className="text-stone-400 hover:text-red-600"
                              aria-label="Remove penalty"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Action Bar + Preview */}
              {hasNonZero && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-amber-800">
                      {t.roundPreview}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {t.zeroSumOk}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tablePlayers.map((p) => {
                      const d = previewDeltas[p.id] ?? 0;
                      if (d === 0) return null;
                      return (
                        <span
                          key={p.id}
                          className={`rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${
                            d > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {p.name} {formatVND(d, true)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetRoundForm}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 text-sm font-bold text-stone-600 shadow-xs transition active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t.reset}
                </button>
                <button
                  type="button"
                  disabled={!canSave || !hasNonZero}
                  onClick={handleSave}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-700 to-red-600 px-5 py-3.5 text-sm font-extrabold text-amber-50 shadow-md shadow-red-900/20 transition active:scale-[0.98] disabled:opacity-40"
                >
                  <Check className="h-4 w-4" />
                  {t.saveRound} ({tableRounds.length + 1}/{maxRounds})
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
