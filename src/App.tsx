import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  History,
  Languages,
  Lock,
  Spade,
  Undo2,
  Users,
  Wallet,
} from 'lucide-react';
import { BetSelector } from './components/BetSelector';
import { HistoryView } from './components/HistoryView';
import { PlayersView } from './components/PlayersView';
import { ScoreStrip } from './components/ScoreStrip';
import { SettlementView } from './components/SettlementView';
import { TienLenEntry } from './components/TienLenEntry';
import { XiDachEntry } from './components/XiDachEntry';
import { dict, PLAYER_COLORS, TIENLEN_TABLE_MAX_ROUNDS, TIENLEN_TABLE_PLAYER_COUNT } from './i18n';
import {
  deleteSessionFromDb,
  fetchSessionsFromDb,
  saveSessionToDb,
} from './lib/api';
import { generateId } from './lib/format';
import { computeBalances } from './lib/settlement';
import {
  type AppState,
  createSession,
  loadAppState,
  saveAppState,
} from './lib/storage';
import type { GameMode, RoundEntry, Session, TabView, TienLenTable } from './types';

interface ToastState {
  message: string;
  showUndo?: boolean;
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [tab, setTab] = useState<TabView>('play');
  const [toast, setToast] = useState<ToastState | null>(null);

  const handleTabChange = (nextTab: TabView) => {
    if (nextTab === tab) return;
    setTab(nextTab);
  };
  const [cloudStatus, setCloudStatus] = useState<
    'idle' | 'saving' | 'loading' | 'success' | 'error'
  >('idle');
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const t = dict[state.lang];

  const activeSession: Session = useMemo(
    () =>
      state.sessions.find((s) => s.id === state.activeSessionId) ??
      state.sessions[0],
    [state.sessions, state.activeSessionId]
  );

  const isOwner = activeSession.isOwner !== false;

  const balances = useMemo(
    () => computeBalances(activeSession.players, activeSession.rounds),
    [activeSession.players, activeSession.rounds]
  );

  const updateActiveSession = (updater: (s: Session) => Session) => {
    if (!isOwner) return;
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === activeSession.id ? { ...updater(s), updatedAt: Date.now() } : s
      ),
    }));
  };

  const handleToggleLang = () => {
    setState((prev) => ({ ...prev, lang: prev.lang === 'vi' ? 'en' : 'vi' }));
  };

  const handleSetMode = (mode: GameMode) => {
    updateActiveSession((s) => ({ ...s, gameMode: mode }));
  };

  const handleSetBaseBet = (baseBet: number) => {
    updateActiveSession((s) => ({ ...s, baseBet }));
  };

  const handleSetDealer = (dealerId: string) => {
    updateActiveSession((s) => ({ ...s, dealerId }));
  };

  const handleSaveRound = (round: RoundEntry) => {
    const tableId = round.meta?.tableId;
    if (tableId) {
      const table = (activeSession.tienLenTables ?? []).find((tbl) => tbl.id === tableId);
      if (table) {
        const count = activeSession.rounds.filter((r) => r.meta?.tableId === tableId).length;
        if (count >= table.maxRounds) {
          setToast({ message: t.tl.tableFullWarning, showUndo: false });
          return;
        }
      }
    }
    updateActiveSession((s) => ({
      ...s,
      rounds: [...s.rounds, round],
      paidTransferIds: [],
    }));
    setToast({ message: t.savedToast, showUndo: true });
  };

  const handleCreateTable = (name: string, playerIds: string[]) => {
    if (playerIds.length !== TIENLEN_TABLE_PLAYER_COUNT) return;
    const uniqueIds = Array.from(new Set(playerIds));
    if (uniqueIds.length !== TIENLEN_TABLE_PLAYER_COUNT) return;
    const newTable: TienLenTable = {
      id: generateId(),
      name,
      playerIds: uniqueIds,
      maxRounds: TIENLEN_TABLE_MAX_ROUNDS,
      createdAt: Date.now(),
    };
    updateActiveSession((s) => ({
      ...s,
      tienLenTables: [...(s.tienLenTables ?? []), newTable],
      activeTienLenTableId: newTable.id,
    }));
  };

  const handleSelectTable = (tableId: string) => {
    updateActiveSession((s) => ({
      ...s,
      activeTienLenTableId: tableId,
    }));
  };

  const handleDeleteTable = (tableId: string) => {
    updateActiveSession((s) => {
      const nextTables = (s.tienLenTables ?? []).filter((tbl) => tbl.id !== tableId);
      const nextActive =
        s.activeTienLenTableId === tableId
          ? nextTables[0]?.id ?? null
          : s.activeTienLenTableId ?? null;
      return {
        ...s,
        tienLenTables: nextTables,
        activeTienLenTableId: nextActive,
      };
    });
  };

  const handleUndoLast = () => {
    if (activeSession.rounds.length === 0) return;
    updateActiveSession((s) => ({
      ...s,
      rounds: s.rounds.slice(0, -1),
      paidTransferIds: [],
    }));
    setToast({ message: t.undoneToast, showUndo: false });
  };

  const handleDeleteRound = (id: string) => {
    updateActiveSession((s) => ({
      ...s,
      rounds: s.rounds.filter((r) => r.id !== id),
      paidTransferIds: [],
    }));
  };

  const handleClearRounds = () => {
    updateActiveSession((s) => ({
      ...s,
      rounds: [],
      paidTransferIds: [],
    }));
  };

  const handleTogglePaid = (transferId: string) => {
    updateActiveSession((s) => {
      const exists = s.paidTransferIds.includes(transferId);
      return {
        ...s,
        paidTransferIds: exists
          ? s.paidTransferIds.filter((id) => id !== transferId)
          : [...s.paidTransferIds, transferId],
      };
    });
  };

  const handleAddPlayer = (name: string) => {
    updateActiveSession((s) => {
      if (s.players.length >= 8) return s;
      const color = PLAYER_COLORS[s.players.length % PLAYER_COLORS.length];
      return {
        ...s,
        players: [...s.players, { id: generateId(), name, color }],
      };
    });
  };

  const handleRenamePlayer = (id: string, name: string) => {
    updateActiveSession((s) => ({
      ...s,
      players: s.players.map((p) => (p.id === id ? { ...p, name } : p)),
    }));
  };

  const handleRemovePlayer = (id: string) => {
    updateActiveSession((s) => {
      if (s.players.length <= 2) return s;
      const nextPlayers = s.players.filter((p) => p.id !== id);
      return {
        ...s,
        players: nextPlayers,
        dealerId: s.dealerId === id ? nextPlayers[0]?.id ?? null : s.dealerId,
      };
    });
  };

  const handleCreateSession = (name: string) => {
    const clonedPlayers = activeSession.players.map((p) => ({ ...p }));
    const next = createSession(name, clonedPlayers);
    setState((prev) => ({
      ...prev,
      activeSessionId: next.id,
      sessions: [next, ...prev.sessions],
    }));
    handleTabChange('play');
  };

  const handleDeleteSession = (id: string) => {
    const target = state.sessions.find((s) => s.id === id);
    if (!target || target.isOwner === false) return;
    setState((prev) => {
      if (prev.sessions.length <= 1) return prev;
      const remaining = prev.sessions.filter((s) => s.id !== id);
      return {
        ...prev,
        sessions: remaining,
        activeSessionId:
          prev.activeSessionId === id ? remaining[0].id : prev.activeSessionId,
      };
    });
    // Best-effort remote delete if DB is configured
    deleteSessionFromDb(id).catch(() => {});
  };

  const handleSaveToCloud = async () => {
    if (!isOwner) return;
    setCloudStatus('saving');
    setCloudMessage(null);
    try {
      await saveSessionToDb(activeSession);
      setCloudStatus('success');
      setCloudMessage(t.players.cloudSaved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setCloudStatus('error');
      setCloudMessage(t.players.cloudError(msg));
    }
  };

  const handleLoadFromCloud = async () => {
    setCloudStatus('loading');
    setCloudMessage(null);
    try {
      const remoteSessions = await fetchSessionsFromDb();
      if (remoteSessions.length === 0) {
        setCloudStatus('success');
        setCloudMessage(t.players.cloudEmpty);
        return;
      }
      setState((prev) => {
        const merged = new Map(prev.sessions.map((s) => [s.id, s]));
        for (const rs of remoteSessions) {
          merged.set(rs.id, rs);
        }
        const sessions = Array.from(merged.values()).sort(
          (a, b) => b.updatedAt - a.updatedAt
        );
        return {
          ...prev,
          sessions,
          activeSessionId: sessions.some((s) => s.id === prev.activeSessionId)
            ? prev.activeSessionId
            : sessions[0].id,
        };
      });
      setCloudStatus('success');
      setCloudMessage(t.players.cloudLoaded(remoteSessions.length));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setCloudStatus('error');
      setCloudMessage(t.players.cloudError(msg));
    }
  };

  const navItems: Array<{ id: TabView; label: string; icon: typeof Calculator }> = [
    { id: 'play', label: t.tabs.play, icon: Calculator },
    { id: 'history', label: t.tabs.history, icon: History },
    { id: 'settle', label: t.tabs.settle, icon: Wallet },
    { id: 'players', label: t.tabs.players, icon: Users },
  ];
  const activeTabIndex = Math.max(0, navItems.findIndex((item) => item.id === tab));

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#FAF6F0] text-stone-900">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col">
        {/* Festive Tết Header */}
        <header className="sticky top-0 z-20 bg-gradient-to-r from-[#8F1219] via-[#B4181F] to-[#8F1219] px-4 pb-3 pt-3 text-amber-50 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/40">
                <Spade className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-black leading-tight tracking-tight text-amber-50">
                  {t.appName}
                </h1>
                <p className="truncate text-[11px] font-medium text-amber-200/90">
                  {activeSession.name} · {t.roundsCount(activeSession.rounds.length)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {isOwner && activeSession.rounds.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndoLast}
                  title={t.undo}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-amber-100 transition hover:bg-white/25 active:scale-95"
                  aria-label={t.undo}
                >
                  <Undo2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleLang}
                className="flex h-8 items-center gap-1 rounded-xl bg-amber-400/20 px-2.5 text-xs font-extrabold text-amber-100 ring-1 ring-amber-300/35 transition hover:bg-amber-400/30 active:scale-95"
              >
                <Languages className="h-3.5 w-3.5" />
                {state.lang.toUpperCase()}
              </button>
            </div>
          </div>

          {/* Mode Toggle */}
          {isOwner && (
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-black/20 p-1">
              <button
                type="button"
                onClick={() => handleSetMode('tienlen')}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  activeSession.gameMode === 'tienlen'
                    ? 'bg-amber-300 text-red-950 shadow-sm'
                    : 'text-amber-100/80 hover:text-white'
                }`}
              >
                🃏 {t.modes.tienlen}
              </button>
              <button
                type="button"
                onClick={() => handleSetMode('xidach')}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  activeSession.gameMode === 'xidach'
                    ? 'bg-amber-300 text-red-950 shadow-sm'
                    : 'text-amber-100/80 hover:text-white'
                }`}
              >
                🂡 {t.modes.xidach}
              </button>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 space-y-3 px-3.5 pb-28 pt-3.5">
          {!isOwner && (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
              <Lock className="h-4 w-4 shrink-0 text-amber-700" />
              <span>{t.readOnlyBanner}</span>
            </div>
          )}

          {/* Always-visible live scoreboard */}
          <ScoreStrip
            players={activeSession.players}
            balances={balances}
            gameMode={activeSession.gameMode}
            dealerId={activeSession.dealerId}
            dealerLabel={t.dealerBadge}
          />

          {/* Pre-rendered tab carousel: slide smoothly between tabs */}
          <div className="-mx-3.5 overflow-x-clip">
            <div
              className="flex items-start transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none"
              style={{ transform: `translate3d(-${activeTabIndex * 100}%, 0, 0)` }}
            >
              {/* Play Tab */}
              <div
                aria-hidden={tab !== 'play'}
                inert={tab !== 'play'}
                className="w-full shrink-0 space-y-3 px-3.5"
              >
                {isOwner ? (
                  <>
                    <BetSelector
                      label={t.baseBet}
                      customLabel={t.customBet}
                      value={activeSession.baseBet}
                      onChange={handleSetBaseBet}
                    />

                    {activeSession.gameMode === 'tienlen' ? (
                      <TienLenEntry
                        players={activeSession.players}
                        rounds={activeSession.rounds}
                        tables={activeSession.tienLenTables ?? []}
                        activeTableId={activeSession.activeTienLenTableId ?? null}
                        baseBet={activeSession.baseBet}
                        t={t}
                        onCreateTable={handleCreateTable}
                        onSelectTable={handleSelectTable}
                        onDeleteTable={handleDeleteTable}
                        onGoToPlayers={() => handleTabChange('players')}
                        onSaveRound={handleSaveRound}
                      />
                    ) : (
                      <XiDachEntry
                        players={activeSession.players}
                        baseBet={activeSession.baseBet}
                        dealerId={activeSession.dealerId}
                        onChangeDealer={handleSetDealer}
                        t={t}
                        onSaveRound={handleSaveRound}
                      />
                    )}
                  </>
                ) : (
                  <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center">
                    <Lock className="mx-auto mb-2 h-7 w-7 text-stone-300" />
                    <p className="text-sm font-semibold text-stone-500">
                      {t.readOnlyPlayHint}
                    </p>
                  </div>
                )}
              </div>

              {/* History Tab */}
              <div
                aria-hidden={tab !== 'history'}
                inert={tab !== 'history'}
                className="w-full shrink-0 space-y-3 px-3.5"
              >
                <HistoryView
                  players={activeSession.players}
                  rounds={activeSession.rounds}
                  tables={activeSession.tienLenTables ?? []}
                  readOnly={!isOwner}
                  t={t}
                  onUndoLast={handleUndoLast}
                  onDeleteRound={handleDeleteRound}
                  onClearAll={handleClearRounds}
                />
              </div>

              {/* Settle Tab */}
              <div
                aria-hidden={tab !== 'settle'}
                inert={tab !== 'settle'}
                className="w-full shrink-0 space-y-3 px-3.5"
              >
                <SettlementView
                  sessionName={activeSession.name}
                  players={activeSession.players}
                  balances={balances}
                  paidTransferIds={activeSession.paidTransferIds}
                  readOnly={!isOwner}
                  onTogglePaid={handleTogglePaid}
                  t={t}
                />
              </div>

              {/* Players Tab */}
              <div
                aria-hidden={tab !== 'players'}
                inert={tab !== 'players'}
                className="w-full shrink-0 space-y-3 px-3.5"
              >
                <PlayersView
                  sessions={state.sessions}
                  activeSession={activeSession}
                  balances={balances}
                  readOnly={!isOwner}
                  t={t}
                  onAddPlayer={handleAddPlayer}
                  onRenamePlayer={handleRenamePlayer}
                  onRemovePlayer={handleRemovePlayer}
                  onSelectSession={(id) => {
                    setState((prev) => ({ ...prev, activeSessionId: id }));
                    handleTabChange('play');
                  }}
                  onCreateSession={handleCreateSession}
                  onDeleteSession={handleDeleteSession}
                  onResetScores={handleClearRounds}
                  cloudStatus={cloudStatus}
                  cloudMessage={cloudMessage}
                  onSaveToCloud={handleSaveToCloud}
                  onLoadFromCloud={handleLoadFromCloud}
                />
              </div>
            </div>
          </div>
        </main>

        {/* Toast Notification with Undo */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 z-30 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow-xl">
              <span>{toast.message}</span>
              {toast.showUndo && (
                <button
                  type="button"
                  onClick={handleUndoLast}
                  className="flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-stone-950 active:scale-95"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  {t.undo}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-stone-200/90 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md">
          <div className="relative grid grid-cols-4">
            {/* Sliding active tab pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/4 px-0.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{ transform: `translate3d(${activeTabIndex * 100}%, 0, 0)` }}
            >
              <div className="h-full w-full rounded-xl bg-red-50" />
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`relative z-10 flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-colors duration-200 active:scale-95 ${
                    active
                      ? 'text-red-700'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

export default App;
