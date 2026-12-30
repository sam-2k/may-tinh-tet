import { useState } from 'react';
import { CHIP_PRESETS } from '../i18n';
import { formatVND } from '../lib/format';

interface BetSelectorProps {
  label: string;
  customLabel: string;
  value: number;
  onChange: (value: number) => void;
}

export function BetSelector({ label, customLabel, value, onChange }: BetSelectorProps) {
  const [editingCustom, setEditingCustom] = useState(false);
  const [draft, setDraft] = useState('');

  const isPreset = CHIP_PRESETS.includes(value);

  const openCustom = () => {
    setDraft(String(value / 1000));
    setEditingCustom(true);
  };

  const applyCustom = () => {
    const parsed = Number(draft.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      onChange(Math.round(parsed * 1000));
    }
    setEditingCustom(false);
  };

  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white p-3 shadow-xs">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          {label}
        </span>
        <span className="text-sm font-extrabold text-red-700 tabular-nums">
          {formatVND(value)} / {value >= 1000 ? 'ván' : 'đ'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CHIP_PRESETS.map((preset) => {
          const active = value === preset && !editingCustom;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setEditingCustom(false);
                onChange(preset);
              }}
              className={`flex-1 rounded-xl px-2.5 py-2 text-xs font-bold transition active:scale-95 ${
                active
                  ? 'bg-red-700 text-amber-50 shadow-xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {formatVND(preset)}
            </button>
          );
        })}

        {editingCustom ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyCustom();
            }}
            className="flex flex-1 items-center gap-1"
          >
            <input
              type="number"
              inputMode="decimal"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={applyCustom}
              placeholder="k"
              className="w-16 rounded-xl border border-red-400 bg-red-50 px-2 py-1.5 text-center text-xs font-bold text-stone-900 outline-none"
            />
            <span className="text-xs font-bold text-stone-500">k</span>
          </form>
        ) : (
          <button
            type="button"
            onClick={openCustom}
            className={`rounded-xl px-3 py-2 text-xs font-bold transition active:scale-95 ${
              !isPreset
                ? 'bg-red-700 text-amber-50 shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            {!isPreset ? formatVND(value) : customLabel}
          </button>
        )}
      </div>
    </div>
  );
}
