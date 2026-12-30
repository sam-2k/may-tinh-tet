import { useMemo, useState } from 'react';
import { Check, Crown, RefreshCw, RotateCcw } from 'lucide-react';
import type { Dictionary } from '../i18n';
import { formatVND, generateId } from '../lib/format';
import type { Player, RoundEntry } from '../types';

type Outcome = -1 | 0 | 1;

interface PlayerResult {
  outcome: Outcome;
  mult: number;
}

interface XiDachEntryProps {
  players: Player[];
  baseBet: number;
  dealerId: string | null;
  onChangeDealer: (id: string) => void;
  t: Dictionary;
  onSaveRound: (round: RoundEntry) => void;
}

export function XiDachEntry({
  players,
  baseBet,
  dealerId,
  onChangeDealer,
  t,
  onSaveRound,
}: XiDachEntryProps) {
  const activeDealerId =
    dealerId && players.some((p) => p.id === dealerId)
      ? dealerId
      : players[0]?.id ?? null;

  const [results, setResults] = useState<Record<string, PlayerResult>>({});

  const nonDealers = useMemo(
    () => players.filter((p) => p.id !== activeDealerId),
    [players, activeDealerId]
  );

  const dealer = players.find((p) => p.id === activeDealerId) ?? null;

  const getResult = (id: string): PlayerResult =>
    results[id] ?? { outcome: 0, mult: 1 };

  const setOutcome = (id: string, outcome: Outcome) => {
    setResults((prev) => ({
      ...prev,
      [id]: { outcome, mult: prev[id]?.mult ?? 1 },
    }));
  };

  const setMult = (id: string, mult: number) => {
    setResults((prev) => ({
      ...prev,
      [id]: {
        outcome: prev[id]?.outcome ?? 1,
        mult,
      },
    }));
  };

  const setAll = (outcome: Outcome) => {
    const next: Record<string, PlayerResult> = {};
    for (const p of nonDealers) {
      next[p.id] = { outcome, mult: outcome === 0 ? 1 : results[p.id]?.mult ?? 1 };
    }
    setResults(next);
  };

  const rotateDealer = () => {
    if (players.length < 2 || !activeDealerId) return;
    const idx = players.findIndex((p) => p.id === activeDealerId);
    const next = players[(idx + 1) % players.length];
    onChangeDealer(next.id);
    setResults({});
  };

  const previewDeltas = useMemo(() => {
    const deltas: Record<string, number> = {};
    for (const p of players) deltas[p.id] = 0;
    if (!activeDealerId) return deltas;

    let dealerTotal = 0;
    for (const p of nonDealers) {
      const res = getResult(p.id);
      const amt = res.outcome * res.mult * baseBet;
      deltas[p.id] = amt;
      dealerTotal -= amt;
    }
    deltas[activeDealerId] = dealerTotal;
    return deltas;
  }, [players, nonDealers, activeDealerId, results, baseBet]);

  const hasNonZero = Object.values(previewDeltas).some((v) => v !== 0);

  const handleSave = () => {
    if (!dealer || !hasNonZero) return;
    let wins = 0;
    let losses = 0;
    for (const p of nonDealers) {
      const o = getResult(p.id).outcome;
      if (o > 0) wins++;
      if (o < 0) losses++;
    }

    onSaveRound({
      id: generateId(),
      timestamp: Date.now(),
      mode: 'xidach',
      summary: t.xd.summary(dealer.name, wins, losses),
      deltas: previewDeltas,
      meta: {
        baseBet,
        dealerId: dealer.id,
      },
    });
    setResults({});
  };

  if (players.length < 2 || !dealer) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
        {t.xd.needPlayers}
      </div>
    );
  }

  const dealerDelta = previewDeltas[dealer.id] ?? 0;

  return (
    <div className="space-y-3">
      {/* Dealer Selector */}
      <div className="rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 to-white p-3.5 shadow-xs">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-800">
            <Crown className="h-4 w-4 text-amber-500" />
            {t.xd.dealer}: <span className="text-stone-900">{dealer.name}</span>
          </div>
          <button
            type="button"
            onClick={rotateDealer}
            className="flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 transition hover:bg-amber-200 active:scale-95"
          >
            <RefreshCw className="h-3 w-3" />
            {t.xd.rotateDealer}
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {players.map((p) => {
            const active = p.id === dealer.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onChangeDealer(p.id);
                  setResults({});
                }}
                className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                  active
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>

        {/* Sweep / All shortcuts */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setAll(-1)}
            className="rounded-xl bg-red-50 px-2 py-1.5 text-[11px] font-bold text-red-700 border border-red-200 transition active:scale-95"
          >
            {t.xd.allLose}
          </button>
          <button
            type="button"
            onClick={() => setAll(0)}
            className="rounded-xl bg-stone-100 px-2 py-1.5 text-[11px] font-bold text-stone-700 border border-stone-200 transition active:scale-95"
          >
            {t.xd.allPush}
          </button>
          <button
            type="button"
            onClick={() => setAll(1)}
            className="rounded-xl bg-emerald-50 px-2 py-1.5 text-[11px] font-bold text-emerald-700 border border-emerald-200 transition active:scale-95"
          >
            {t.xd.allWin}
          </button>
        </div>
      </div>

      {/* Player rows */}
      <div className="space-y-2">
        {nonDealers.map((p) => {
          const res = getResult(p.id);
          const delta = res.outcome * res.mult * baseBet;

          return (
            <div
              key={p.id}
              className="rounded-2xl border border-stone-200/80 bg-white p-3 shadow-xs"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-sm font-bold text-stone-900">{p.name}</span>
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

              <div className="flex items-center gap-2">
                {/* Win / Push / Lose */}
                <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1">
                  <button
                    type="button"
                    onClick={() => setOutcome(p.id, -1)}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      res.outcome === -1
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'text-stone-600 hover:bg-white/60'
                    }`}
                  >
                    {t.xd.lose}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutcome(p.id, 0)}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      res.outcome === 0
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:bg-white/60'
                    }`}
                  >
                    {t.xd.push}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutcome(p.id, 1)}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      res.outcome === 1
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-stone-600 hover:bg-white/60'
                    }`}
                  >
                    {t.xd.win}
                  </button>
                </div>

                {/* Multiplier quick buttons */}
                <div className="flex gap-1">
                  {[1, 2, 3].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMult(p.id, m)}
                      className={`h-9 w-9 rounded-xl text-xs font-extrabold transition active:scale-95 ${
                        res.mult === m
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      ×{m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Dealer Preview */}
      <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-amber-600" />
          <span className="text-xs font-bold text-amber-900">
            {t.xd.dealerPreview} ({dealer.name})
          </span>
        </div>
        <span
          className={`text-base font-black tabular-nums ${
            dealerDelta > 0
              ? 'text-emerald-700'
              : dealerDelta < 0
                ? 'text-red-700'
                : 'text-stone-500'
          }`}
        >
          {formatVND(dealerDelta, true)}
        </span>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={() => setResults({})}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 text-sm font-bold text-stone-600 shadow-xs transition active:scale-95"
        >
          <RotateCcw className="h-4 w-4" />
          {t.reset}
        </button>
        <button
          type="button"
          disabled={!hasNonZero}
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
