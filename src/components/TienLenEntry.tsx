import { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import type { Dictionary } from '../i18n';
import { DEFAULT_TIENLEN_MULTIPLIERS } from '../i18n';
import { formatVND, generateId } from '../lib/format';
import type { PenaltyItem, Player, RoundEntry } from '../types';

interface TienLenEntryProps {
  players: Player[];
  baseBet: number;
  t: Dictionary;
  onSaveRound: (round: RoundEntry) => void;
}

function getMultipliers(count: number): number[] {
  if (DEFAULT_TIENLEN_MULTIPLIERS[count]) {
    return DEFAULT_TIENLEN_MULTIPLIERS[count];
  }
  // Symmetric fallback for 7-8 players
  const half = Math.floor(count / 2);
  const arr: number[] = [];
  for (let i = half; i >= 1; i--) arr.push(i);
  if (count % 2 === 1) arr.push(0);
  for (let i = 1; i <= half; i++) arr.push(-i);
  return arr;
}

export function TienLenEntry({ players, baseBet, t, onSaveRound }: TienLenEntryProps) {
  const [rankedIds, setRankedIds] = useState<string[]>([]);
  const [toiTrangWinnerId, setToiTrangWinnerId] = useState<string | null>(null);
  const [toiTrangMode, setToiTrangMode] = useState(false);
  const [penalties, setPenalties] = useState<PenaltyItem[]>([]);
  const [showPenaltyForm, setShowPenaltyForm] = useState(false);

  // Penalty form state
  const [fromId, setFromId] = useState<string>(players[1]?.id ?? players[0]?.id ?? '');
  const [toId, setToId] = useState<string>(players[0]?.id ?? '');
  const [penaltyMult, setPenaltyMult] = useState<number>(1);
  const [penaltyLabel, setPenaltyLabel] = useState<string>(t.tl.presets.heoDen);
  const [customAmountK, setCustomAmountK] = useState<string>('');

  const multipliers = useMemo(() => getMultipliers(players.length), [players.length]);

  const toggleRank = (playerId: string) => {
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
      // Auto-fill the last remaining player for 1 less tap!
      if (next.length === players.length - 1) {
        const last = players.find((p) => !next.includes(p.id));
        if (last) next.push(last.id);
      }
      return next;
    });
  };

  const resetAll = () => {
    setRankedIds([]);
    setToiTrangWinnerId(null);
    setToiTrangMode(false);
    setPenalties([]);
    setShowPenaltyForm(false);
  };

  const addPenalty = () => {
    const validFrom = players.some((p) => p.id === fromId) ? fromId : players[1]?.id;
    const validTo = players.some((p) => p.id === toId) ? toId : players[0]?.id;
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
    for (const p of players) deltas[p.id] = 0;

    if (toiTrangWinnerId) {
      const winPerPlayer = baseBet * 2;
      for (const p of players) {
        if (p.id === toiTrangWinnerId) {
          deltas[p.id] += winPerPlayer * (players.length - 1);
        } else {
          deltas[p.id] -= winPerPlayer;
        }
      }
    } else if (rankedIds.length === players.length) {
      rankedIds.forEach((id, idx) => {
        deltas[id] = (deltas[id] ?? 0) + multipliers[idx] * baseBet;
      });
    }

    for (const pen of penalties) {
      deltas[pen.fromId] = (deltas[pen.fromId] ?? 0) - pen.amount;
      deltas[pen.toId] = (deltas[pen.toId] ?? 0) + pen.amount;
    }

    return deltas;
  }, [players, rankedIds, toiTrangWinnerId, baseBet, multipliers, penalties]);

  const canSave =
    Boolean(toiTrangWinnerId) ||
    rankedIds.length === players.length ||
    penalties.length > 0;

  const hasNonZero = Object.values(previewDeltas).some((v) => v !== 0);

  const handleSave = () => {
    if (!canSave || !hasNonZero) return;

    const nameMap = new Map(players.map((p) => [p.id, p.name]));
    let summary = '';
    if (toiTrangWinnerId) {
      summary = t.tl.summaryToiTrang(nameMap.get(toiTrangWinnerId) ?? '?');
    } else if (rankedIds.length === players.length) {
      const first = nameMap.get(rankedIds[0]) ?? '?';
      const last = nameMap.get(rankedIds[rankedIds.length - 1]) ?? '?';
      summary = t.tl.summaryRank(first, last);
    } else {
      summary = t.tl.penalties;
    }

    if (penalties.length > 0 && (toiTrangWinnerId || rankedIds.length === players.length)) {
      summary += ` + ${penalties.length} phạt`;
    }

    onSaveRound({
      id: generateId(),
      timestamp: Date.now(),
      mode: 'tienlen',
      summary,
      deltas: previewDeltas,
      meta: {
        baseBet,
        ranks: rankedIds.length === players.length ? rankedIds : undefined,
        penalties: penalties.length > 0 ? penalties : undefined,
      },
    });

    resetAll();
  };

  if (players.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
        {t.tl.needPlayers}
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

  return (
    <div className="space-y-3">
      {/* Tap-to-rank card */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-stone-700">
              {toiTrangMode ? t.tl.toiTrangHint : t.tl.rankInstruction}
            </p>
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
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t.tl.toiTrangBtn}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => {
            const rankIdx = rankedIds.indexOf(p.id);
            const isToiTrangWinner = toiTrangWinnerId === p.id;
            const mult = rankIdx >= 0 ? multipliers[rankIdx] : 0;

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
                      : rankIdx === players.length - 1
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
                  <span className="truncate text-sm font-bold text-stone-900">
                    {p.name}
                  </span>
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
                          : rankIdx === players.length - 1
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
                  <span className="text-xs font-medium text-stone-300">#{rankedIds.length + 1}</span>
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
                setFromId(players[1]?.id ?? players[0]?.id ?? '');
                setToId(players[0]?.id ?? '');
              }
              setShowPenaltyForm((s) => !s);
            }}
            className="flex items-center gap-1 rounded-xl bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100 active:scale-95"
          >
            {showPenaltyForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {t.tl.addPenalty}
          </button>
        </div>

        {showPenaltyForm && (
          <div className="mt-3 space-y-2.5 rounded-xl bg-stone-50 p-3">
            <div className="flex flex-wrap gap-1.5">
              {penaltyPresets.map((preset) => {
                const active = penaltyLabel === preset.label && customAmountK === '';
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
                        : 'bg-white text-stone-700 border border-stone-200'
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
                  {players.map((p) => (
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
                  {players.map((p) => (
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
              const fromName = players.find((p) => p.id === pen.fromId)?.name ?? '?';
              const toName = players.find((p) => p.id === pen.toId)?.name ?? '?';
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
                    <span className="font-extrabold text-red-700 tabular-nums">
                      {formatVND(pen.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPenalties((prev) => prev.filter((item) => item.id !== pen.id))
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
            {players.map((p) => {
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
          onClick={resetAll}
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
          {t.saveRound}
        </button>
      </div>
    </div>
  );
}
