import { useState } from 'react';
import { Cloud, CloudDownload, CloudUpload, FolderPlus, Lock, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import type { Dictionary } from '../i18n';
import { formatVND } from '../lib/format';
import type { Player, Session } from '../types';

interface PlayersViewProps {
  sessions: Session[];
  activeSession: Session;
  balances: Record<string, number>;
  readOnly?: boolean;
  t: Dictionary;
  onAddPlayer: (name: string) => void;
  onRenamePlayer: (id: string, name: string) => void;
  onRemovePlayer: (id: string) => void;
  onSelectSession: (id: string) => void;
  onCreateSession: (name: string) => void;
  onDeleteSession: (id: string) => void;
  onResetScores: () => void;
  cloudStatus: 'idle' | 'saving' | 'loading' | 'success' | 'error';
  cloudMessage: string | null;
  onSaveToCloud: () => void;
  onLoadFromCloud: () => void;
}

export function PlayersView({
  sessions,
  activeSession,
  balances,
  readOnly = false,
  t,
  onAddPlayer,
  onRenamePlayer,
  onRemovePlayer,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onResetScores,
  cloudStatus,
  cloudMessage,
  onSaveToCloud,
  onLoadFromCloud,
}: PlayersViewProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddPlayer(trimmed);
    setNewName('');
  };

  const commitRename = (id: string) => {
    const trimmed = editDraft.trim();
    if (trimmed) onRenamePlayer(id, trimmed);
    setEditingId(null);
  };

  const handleNewSession = () => {
    const name = window.prompt(t.players.newSessionPrompt, t.players.defaultSessionName);
    if (name && name.trim()) {
      onCreateSession(name.trim());
    }
  };

  return (
    <div className="space-y-3">
      {/* Players management */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-stone-900">{t.players.title}</h2>
          <span className="text-xs font-semibold text-stone-400">
            {activeSession.players.length}/8
          </span>
        </div>
        <p className="mb-3 text-[11px] text-stone-500">{t.players.renameHint}</p>

        <form onSubmit={handleAdd} className="mb-3 flex gap-2">
          <input
            type="text"
            value={newName}
            disabled={readOnly}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t.players.addPlaceholder}
            maxLength={20}
            className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-900 outline-none focus:border-red-500 focus:bg-white disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={readOnly || !newName.trim() || activeSession.players.length >= 8}
            className="flex items-center gap-1 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-800 disabled:opacity-40"
          >
            <UserPlus className="h-4 w-4" />
            {t.players.addBtn}
          </button>
        </form>

        <ul className="space-y-2">
          {activeSession.players.map((p: Player) => {
            const bal = balances[p.id] ?? 0;
            const isEditing = editingId === p.id;
            return (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50/70 px-3 py-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  {isEditing ? (
                    <input
                      autoFocus
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onBlur={() => commitRename(p.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(p.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      maxLength={20}
                      className="w-full rounded-lg border border-red-400 bg-white px-2 py-1 text-sm font-bold text-stone-900 outline-none"
                    />
                  ) : readOnly ? (
                    <span className="truncate text-left text-sm font-bold text-stone-900">
                      {p.name}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(p.id);
                        setEditDraft(p.name);
                      }}
                      className="truncate text-left text-sm font-bold text-stone-900 hover:text-red-700"
                    >
                      {p.name}
                    </button>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-xs font-extrabold tabular-nums ${
                      bal > 0
                        ? 'text-emerald-700'
                        : bal < 0
                          ? 'text-red-700'
                          : 'text-stone-400'
                    }`}
                  >
                    {formatVND(bal, true)}
                  </span>
                  {!readOnly && (
                    <button
                      type="button"
                      disabled={activeSession.players.length <= 2}
                      onClick={() => onRemovePlayer(p.id)}
                      className="rounded-lg p-1.5 text-stone-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-25"
                      aria-label={t.players.remove}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Sessions */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-stone-900">
            {t.players.sessionsTitle}
          </h2>
          <button
            type="button"
            onClick={handleNewSession}
            className="flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-200"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            {t.players.newSession}
          </button>
        </div>

        <ul className="space-y-1.5">
          {sessions.map((s) => {
            const active = s.id === activeSession.id;
            const owned = s.isOwner !== false;
            return (
              <li
                key={s.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition ${
                  active
                    ? 'border-red-300 bg-red-50/70'
                    : 'border-stone-200 bg-white hover:bg-stone-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSession(s.id)}
                  className="flex min-w-0 flex-1 flex-col text-left"
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`truncate text-sm font-bold ${
                        active ? 'text-red-800' : 'text-stone-800'
                      }`}
                    >
                      {s.name}
                    </span>
                    {!owned && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        <Lock className="h-2.5 w-2.5" />
                        {t.readOnlyBadge}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-stone-500">
                    {s.players.length} · {t.roundsCount(s.rounds.length)}
                  </span>
                </button>
                {sessions.length > 1 && owned && (
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-red-100 hover:text-red-600"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.players.resetScoresConfirm)) {
                onResetScores();
              }
            }}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.players.resetScores}
          </button>
        )}
      </div>

      {/* Turso Cloud DB Sync */}
      <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <Cloud className="h-4 w-4 text-sky-600" />
          <h2 className="text-sm font-extrabold text-stone-900">
            {t.players.cloudTitle}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={readOnly || cloudStatus === 'saving' || cloudStatus === 'loading'}
            onClick={onSaveToCloud}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-sky-700 disabled:opacity-50 active:scale-95"
          >
            <CloudUpload className="h-4 w-4" />
            {cloudStatus === 'saving' ? t.players.cloudSaving : t.players.cloudSave}
          </button>

          <button
            type="button"
            disabled={cloudStatus === 'saving' || cloudStatus === 'loading'}
            onClick={onLoadFromCloud}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs font-bold text-sky-800 transition hover:bg-sky-100 disabled:opacity-50 active:scale-95"
          >
            <CloudDownload className="h-4 w-4" />
            {cloudStatus === 'loading' ? t.players.cloudLoading : t.players.cloudLoad}
          </button>
        </div>

        {cloudMessage && (
          <p
            className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${
              cloudStatus === 'error'
                ? 'bg-red-50 text-red-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {cloudMessage}
          </p>
        )}
      </div>
    </div>
  );
}
