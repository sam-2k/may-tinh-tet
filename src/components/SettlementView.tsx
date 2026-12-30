import { useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, Sparkles } from 'lucide-react';
import type { Dictionary } from '../i18n';
import { formatFullVND, formatVND } from '../lib/format';
import { computeSettlementTransfers } from '../lib/settlement';
import type { Player } from '../types';

interface SettlementViewProps {
  sessionName: string;
  players: Player[];
  balances: Record<string, number>;
  paidTransferIds: string[];
  readOnly?: boolean;
  onTogglePaid: (transferId: string) => void;
  t: Dictionary;
}

export function SettlementView({
  sessionName,
  players,
  balances,
  paidTransferIds,
  readOnly = false,
  onTogglePaid,
  t,
}: SettlementViewProps) {
  const [copied, setCopied] = useState(false);

  const transfers = useMemo(
    () => computeSettlementTransfers(players, balances),
    [players, balances]
  );

  const sortedPlayers = useMemo(
    () =>
      [...players].sort(
        (a, b) => (balances[b.id] ?? 0) - (balances[a.id] ?? 0)
      ),
    [players, balances]
  );

  const handleCopy = async () => {
    const lines = [
      `🧧 ${t.appName} — ${sessionName}`,
      '',
      ...sortedPlayers.map(
        (p) => `• ${p.name}: ${formatFullVND(balances[p.id] ?? 0)}`
      ),
    ];

    if (transfers.length > 0) {
      lines.push('', `💸 ${t.settle.title}`);
      for (const tr of transfers) {
        const done = paidTransferIds.includes(tr.id) ? ' ✅' : '';
        lines.push(
          `• ${tr.fromName} → ${tr.toName}: ${formatFullVND(tr.amount)}${done}`
        );
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback ignored
    }
  };

  return (
    <div className="space-y-3">
      {/* Smart transfers card */}
      <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50/90 to-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-stone-900">
              <Sparkles className="h-4 w-4 text-amber-500" />
              {t.settle.title}
            </h2>
            <p className="mt-0.5 text-xs text-stone-600">{t.settle.desc}</p>
          </div>
          {transfers.length > 0 && (
            <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-extrabold text-red-700">
              {t.settle.transfersCount(transfers.length)}
            </span>
          )}
        </div>

        {transfers.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-2xl bg-emerald-50 py-6 text-center">
            <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-500" />
            <p className="text-sm font-extrabold text-emerald-800">
              {t.settle.balanced}
            </p>
            <p className="text-xs text-emerald-600">{t.settle.balancedSub}</p>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {transfers.map((tr) => {
              const isPaid = paidTransferIds.includes(tr.id);
              return (
                <li key={tr.id}>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => onTogglePaid(tr.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left transition ${
                      readOnly ? 'cursor-default' : 'active:scale-[0.99]'
                    } ${
                      isPaid
                        ? 'border-emerald-200 bg-emerald-50/70 opacity-75'
                        : readOnly
                          ? 'border-stone-200 bg-white'
                          : 'border-stone-200 bg-white hover:border-amber-300'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                          isPaid
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-stone-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm">
                        <span
                          className={`font-extrabold ${
                            isPaid ? 'line-through text-stone-500' : 'text-red-700'
                          }`}
                        >
                          {tr.fromName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                        <span
                          className={`font-extrabold ${
                            isPaid ? 'line-through text-stone-500' : 'text-emerald-700'
                          }`}
                        >
                          {tr.toName}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end">
                      <span
                        className={`text-sm font-black tabular-nums ${
                          isPaid ? 'line-through text-stone-400' : 'text-stone-900'
                        }`}
                      >
                        {formatVND(tr.amount)}
                      </span>
                      {isPaid && (
                        <span className="text-[10px] font-bold text-emerald-700">
                          {t.settle.paid}
                        </span>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-stone-800 active:scale-[0.98]"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          {copied ? t.settle.copied : t.settle.copySummary}
        </button>
      </div>

      {/* Balances Ranking */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-stone-500">
          {t.settle.balancesTitle}
        </h3>
        <ul className="divide-y divide-stone-100">
          {sortedPlayers.map((p, idx) => {
            const bal = balances[p.id] ?? 0;
            return (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-center text-xs font-extrabold text-stone-400">
                    {idx + 1}
                  </span>
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-sm font-bold text-stone-900">{p.name}</span>
                </div>
                <span
                  className={`text-sm font-black tabular-nums ${
                    bal > 0
                      ? 'text-emerald-700'
                      : bal < 0
                        ? 'text-red-700'
                        : 'text-stone-400'
                  }`}
                >
                  {formatFullVND(bal)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
