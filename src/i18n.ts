import type { Lang } from './types';

export const PLAYER_COLORS = [
  '#DC2626', // red
  '#D97706', // amber
  '#059669', // emerald
  '#2563EB', // blue
  '#7C3AED', // violet
  '#DB2777', // pink
  '#0891B2', // cyan
  '#65A30D', // lime
];

export const CHIP_PRESETS = [5000, 10000, 20000, 50000, 100000];

export const TIENLEN_TABLE_PLAYER_COUNT = 4;
export const TIENLEN_TABLE_MAX_ROUNDS = 15;

export const DEFAULT_TIENLEN_MULTIPLIERS: Record<number, number[]> = {
  2: [1, -1],
  3: [1, 0, -1],
  4: [2, 1, -1, -2],
  5: [2, 1, 0, -1, -2],
  6: [3, 2, 1, -1, -2, -3],
};

export interface Dictionary {
  appName: string;
  subtitle: string;
  tabs: {
    play: string;
    history: string;
    settle: string;
    players: string;
  };
  modes: {
    tienlen: string;
    xidach: string;
  };
  baseBet: string;
  customBet: string;
  saveRound: string;
  reset: string;
  undo: string;
  undoneToast: string;
  savedToast: string;
  zeroSumOk: string;
  readOnlyBanner: string;
  readOnlyBadge: string;
  readOnlyPlayHint: string;
  roundsCount: (n: number) => string;
  // Scoreboard
  scoreboard: string;
  dealerBadge: string;
  // Tien Len
  tl: {
    rankInstruction: string;
    ranks: string[];
    rankFallback: (i: number) => string;
    penalties: string;
    addPenalty: string;
    from: string;
    to: string;
    reason: string;
    amount: string;
    presets: {
      heoDen: string;
      heoDo: string;
      tuQuy: string;
      doiThong3: string;
      doiThong4: string;
      toiTrang: string;
      custom: string;
    };
    toiTrangBtn: string;
    toiTrangHint: string;
    needPlayers: string;
    summaryRank: (first: string, last: string) => string;
    summaryToiTrang: (winner: string) => string;
    // Tables (4 players, 15 rounds)
    tablesTitle: string;
    newTable: string;
    createTableTitle: string;
    createTableHint: (n: number) => string;
    tableNameLabel: string;
    tableNamePlaceholder: (n: number) => string;
    selectPlayersLabel: string;
    selectedCount: (selected: number, required: number) => string;
    createTableBtn: string;
    needFourPlayers: string;
    goToPlayersBtn: string;
    roundProgress: (current: number, max: number) => string;
    roundsLeft: (left: number) => string;
    tableCompleted: string;
    tableCompletedDesc: (max: number) => string;
    tableStandings: string;
    startNewTable: string;
    deleteTableConfirm: (name: string) => string;
    tableFullWarning: string;
    tablePenaltyCount: (n: number) => string;
    seatingOrderTitle: string;
    seatingOrderHint: string;
    upperHand: string;
    lowerHand: string;
    goesFirst: string;
    goesFirstBadge: string;
    lastWinner: string;
    roundsNavLabel: string;
    roundShort: (n: number) => string;
    roundDetailTitle: (n: number, max: number) => string;
    backToCurrentRound: (n: number) => string;
  };
  // Xi Dach
  xd: {
    dealer: string;
    rotateDealer: string;
    allLose: string;
    allPush: string;
    allWin: string;
    lose: string;
    push: string;
    win: string;
    multiplier: string;
    handTags: {
      normal: string;
      xiDach: string;
      nguLinh: string;
      xiBan: string;
    };
    dealerPreview: string;
    needPlayers: string;
    summary: (dealer: string, wins: number, losses: number) => string;
  };
  // Preview
  roundPreview: string;
  // History
  history: {
    empty: string;
    deleteConfirm: string;
    deleteBtn: string;
    justNow: string;
    clearAll: string;
    clearAllConfirm: string;
  };
  // Settlement
  settle: {
    title: string;
    desc: string;
    balanced: string;
    balancedSub: string;
    transfersCount: (n: number) => string;
    pays: string;
    paid: string;
    copySummary: string;
    copied: string;
    balancesTitle: string;
  };
  // Players & Sessions
  players: {
    title: string;
    addPlaceholder: string;
    addBtn: string;
    renameHint: string;
    remove: string;
    minPlayers: string;
    maxPlayers: string;
    sessionsTitle: string;
    newSession: string;
    newSessionPrompt: string;
    defaultSessionName: string;
    resetScores: string;
    resetScoresConfirm: string;
    cloudTitle: string;
    cloudSave: string;
    cloudLoad: string;
    cloudSaving: string;
    cloudLoading: string;
    cloudSaved: string;
    cloudLoaded: (n: number) => string;
    cloudEmpty: string;
    cloudError: (msg: string) => string;
  };
  common: {
    cancel: string;
    confirm: string;
    close: string;
    edit: string;
    delete: string;
  };
}

export const dict: Record<Lang, Dictionary> = {
  vi: {
    appName: 'Máy Tính Tết',
    subtitle: 'Tiến Lên & Xì Dách',
    tabs: {
      play: 'Ghi ván',
      history: 'Lịch sử',
      settle: 'Tổng kết',
      players: 'Người chơi',
    },
    modes: {
      tienlen: 'Tiến Lên',
      xidach: 'Xì Dách',
    },
    baseBet: 'Mức cược',
    customBet: 'Khác',
    saveRound: 'Lưu ván này',
    reset: 'Đặt lại',
    undo: 'Hoàn tác',
    undoneToast: 'Đã hoàn tác ván vừa lưu',
    savedToast: 'Đã lưu ván!',
    zeroSumOk: 'Cân bằng 0đ',
    readOnlyBanner: 'Chế độ chỉ xem — chỉ người tạo mới có thể chỉnh sửa phiên này.',
    readOnlyBadge: 'Chỉ xem',
    readOnlyPlayHint: 'Bạn không thể ghi hoặc sửa ván trong phiên của người khác.',
    roundsCount: (n) => `${n} ván`,
    scoreboard: 'Bảng điểm',
    dealerBadge: 'Cái',
    tl: {
      rankInstruction: 'Chạm tên theo thứ tự về đích',
      ranks: ['Nhất', 'Nhì', 'Ba', 'Tư', 'Năm', 'Sáu'],
      rankFallback: (i) => `Hạng ${i}`,
      penalties: 'Chặt / Phạt thêm',
      addPenalty: 'Thêm phạt',
      from: 'Người thua',
      to: 'Người ăn',
      reason: 'Lý do',
      amount: 'Số tiền',
      presets: {
        heoDen: 'Heo đen',
        heoDo: 'Heo đỏ',
        tuQuy: 'Tứ quý',
        doiThong3: '3 đôi thông',
        doiThong4: '4 đôi thông',
        toiTrang: 'Tới trắng',
        custom: 'Tùy chỉnh',
      },
      toiTrangBtn: 'Tới trắng',
      toiTrangHint: 'Chọn người tới trắng (ăn hết bàn ×2)',
      needPlayers: 'Cần ít nhất 2 người chơi để ghi Tiến Lên.',
      summaryRank: (first, last) => `${first} nhất · ${last} bét`,
      summaryToiTrang: (winner) => `${winner} tới trắng`,
      tablesTitle: 'Bàn Tiến Lên',
      newTable: 'Tạo bàn',
      createTableTitle: 'Tạo bàn Tiến Lên mới',
      createTableHint: (n) => `Mỗi bàn gồm đúng 4 người chơi và tối đa ${n} ván.`,
      tableNameLabel: 'Tên bàn',
      tableNamePlaceholder: (n) => `Bàn ${n}`,
      selectPlayersLabel: 'Chọn đúng 4 người chơi',
      selectedCount: (selected, required) => `${selected}/${required} người`,
      createTableBtn: 'Bắt đầu bàn chơi',
      needFourPlayers: 'Cần ít nhất 4 người chơi trong phiên để tạo bàn Tiến Lên.',
      goToPlayersBtn: 'Thêm người chơi',
      roundProgress: (current, max) => `Ván ${current}/${max}`,
      roundsLeft: (left) => `Còn ${left} ván`,
      tableCompleted: 'Hoàn thành bàn!',
      tableCompletedDesc: (max) => `Đã chơi đủ ${max}/${max} ván. Tạo bàn mới để tiếp tục nhé.`,
      tableStandings: 'Kết quả bàn này',
      startNewTable: 'Tạo bàn mới',
      deleteTableConfirm: (name) => `Xóa "${name}" khỏi danh sách bàn? (Điểm và lịch sử các ván đã lưu vẫn được giữ nguyên.)`,
      tableFullWarning: 'Bàn đã đủ 15 ván',
      tablePenaltyCount: (n) => `+ ${n} phạt`,
      seatingOrderTitle: 'Vòng đánh (Tay trên / Tay dưới)',
      seatingOrderHint: 'Thứ tự chọn quyết định ai đánh trước/sau (1 → 2 → 3 → 4 → 1).',
      upperHand: 'Tay trên',
      lowerHand: 'Tay dưới',
      goesFirst: 'Đi trước',
      goesFirstBadge: 'Đi trước',
      lastWinner: 'Về nhất',
      roundsNavLabel: 'Các ván',
      roundShort: (n) => `V${n}`,
      roundDetailTitle: (n, max) => `Kết quả ván ${n}/${max}`,
      backToCurrentRound: (n) => `Về ván ${n} (đang ghi)`,
    },
    xd: {
      dealer: 'Nhà cái',
      rotateDealer: 'Đổi cái',
      allLose: 'Nhà cái ăn hết',
      allPush: 'Hòa hết',
      allWin: 'Nhà cái chung hết',
      lose: 'Thua',
      push: 'Hòa',
      win: 'Thắng',
      multiplier: 'Hệ số',
      handTags: {
        normal: '×1',
        xiDach: '×2',
        nguLinh: '×2 NL',
        xiBan: '×3',
      },
      dealerPreview: 'Cái ván này',
      needPlayers: 'Cần ít nhất 2 người chơi (1 cái + 1 con).',
      summary: (dealer, wins, losses) => `Cái ${dealer} · Con thắng ${wins}, thua ${losses}`,
    },
    roundPreview: 'Xem trước biến động',
    history: {
      empty: 'Chưa có ván nào được lưu.\nVào mục "Ghi ván" để bắt đầu nhé!',
      deleteConfirm: 'Xóa ván này khỏi bảng điểm?',
      deleteBtn: 'Xóa',
      justNow: 'Vừa xong',
      clearAll: 'Xóa lịch sử',
      clearAllConfirm: 'Xóa toàn bộ lịch sử ván chơi trong phiên này?',
    },
    settle: {
      title: 'Ai trả ai?',
      desc: 'Tối ưu số lần chuyển tiền ít nhất để hòa cả bàn.',
      balanced: 'Cả bàn đã hòa nhau!',
      balancedSub: 'Không ai nợ ai đồng nào.',
      transfersCount: (n) => `${n} giao dịch`,
      pays: 'trả cho',
      paid: 'Đã trả',
      copySummary: 'Sao chép tổng kết',
      copied: 'Đã sao chép!',
      balancesTitle: 'Tổng kết từng người',
    },
    players: {
      title: 'Danh sách người chơi',
      addPlaceholder: 'Tên người chơi mới...',
      addBtn: 'Thêm',
      renameHint: 'Nhấn vào tên để sửa nhanh',
      remove: 'Xóa',
      minPlayers: 'Cần tối thiểu 2 người chơi',
      maxPlayers: 'Tối đa 8 người chơi',
      sessionsTitle: 'Phiên chơi',
      newSession: 'Tạo phiên mới',
      newSessionPrompt: 'Tên phiên chơi mới:',
      defaultSessionName: 'Tết vui vẻ',
      resetScores: 'Đặt lại điểm phiên này',
      resetScoresConfirm: 'Xóa hết các ván để chơi lại từ 0đ?',
      cloudTitle: 'Đồng bộ đám mây (Turso DB)',
      cloudSave: 'Lưu phiên lên DB',
      cloudLoad: 'Tải từ DB',
      cloudSaving: 'Đang lưu...',
      cloudLoading: 'Đang tải...',
      cloudSaved: 'Đã lưu phiên lên Turso DB!',
      cloudLoaded: (n) => `Đã tải ${n} phiên từ DB.`,
      cloudEmpty: 'Chưa có phiên nào trên DB.',
      cloudError: (msg) => `Lỗi DB: ${msg}`,
    },
    common: {
      cancel: 'Hủy',
      confirm: 'Đồng ý',
      close: 'Đóng',
      edit: 'Sửa',
      delete: 'Xóa',
    },
  },
  en: {
    appName: 'Tết Score',
    subtitle: 'Tiến Lên & Blackjack',
    tabs: {
      play: 'Play',
      history: 'History',
      settle: 'Settle',
      players: 'Players',
    },
    modes: {
      tienlen: 'Tiến Lên',
      xidach: 'Blackjack',
    },
    baseBet: 'Base Bet',
    customBet: 'Other',
    saveRound: 'Save Round',
    reset: 'Reset',
    undo: 'Undo',
    undoneToast: 'Last round undone',
    savedToast: 'Round saved!',
    zeroSumOk: 'Balanced 0đ',
    readOnlyBanner: 'Read-only — only the creator can update this session.',
    readOnlyBadge: 'Read-only',
    readOnlyPlayHint: 'You cannot record or edit rounds in another user’s session.',
    roundsCount: (n) => `${n} round${n === 1 ? '' : 's'}`,
    scoreboard: 'Scoreboard',
    dealerBadge: 'Dealer',
    tl: {
      rankInstruction: 'Tap players in finishing order',
      ranks: ['1st', '2nd', '3rd', '4th', '5th', '6th'],
      rankFallback: (i) => `#${i}`,
      penalties: 'Chops / Penalties',
      addPenalty: 'Add penalty',
      from: 'Payer',
      to: 'Winner',
      reason: 'Reason',
      amount: 'Amount',
      presets: {
        heoDen: 'Black 2',
        heoDo: 'Red 2',
        tuQuy: '4-of-a-kind',
        doiThong3: '3 pairs',
        doiThong4: '4 pairs',
        toiTrang: 'Instant win',
        custom: 'Custom',
      },
      toiTrangBtn: 'Instant Win',
      toiTrangHint: 'Pick the player who wins ×2 from everyone',
      needPlayers: 'Add at least 2 players to score Tiến Lên.',
      summaryRank: (first, last) => `${first} 1st · ${last} last`,
      summaryToiTrang: (winner) => `${winner} instant win`,
      tablesTitle: 'Tiến Lên Tables',
      newTable: 'New table',
      createTableTitle: 'Create a Tiến Lên table',
      createTableHint: (n) => `Each table seats exactly 4 players for up to ${n} rounds.`,
      tableNameLabel: 'Table name',
      tableNamePlaceholder: (n) => `Table ${n}`,
      selectPlayersLabel: 'Select exactly 4 players',
      selectedCount: (selected, required) => `${selected}/${required} selected`,
      createTableBtn: 'Start table',
      needFourPlayers: 'Add at least 4 players to this session to create a Tiến Lên table.',
      goToPlayersBtn: 'Manage players',
      roundProgress: (current, max) => `Round ${current}/${max}`,
      roundsLeft: (left) => `${left} left`,
      tableCompleted: 'Table completed!',
      tableCompletedDesc: (max) => `All ${max}/${max} rounds are done. Create a new table to keep playing.`,
      tableStandings: 'Table standings',
      startNewTable: 'Create new table',
      deleteTableConfirm: (name) => `Remove "${name}" from the table list? (Saved round scores and history will be kept.)`,
      tableFullWarning: 'Table reached 15 rounds',
      tablePenaltyCount: (n) => `+ ${n} penalty`,
      seatingOrderTitle: 'Turn order (Upstream / Downstream)',
      seatingOrderHint: 'Selection order sets play direction (1 → 2 → 3 → 4 → 1).',
      upperHand: 'Upstream',
      lowerHand: 'Downstream',
      goesFirst: 'Goes first',
      goesFirstBadge: 'Leads',
      lastWinner: 'Winner',
      roundsNavLabel: 'Rounds',
      roundShort: (n) => `R${n}`,
      roundDetailTitle: (n, max) => `Round ${n}/${max} result`,
      backToCurrentRound: (n) => `Back to round ${n}`,
    },
    xd: {
      dealer: 'Dealer',
      rotateDealer: 'Next dealer',
      allLose: 'Dealer sweeps',
      allPush: 'All push',
      allWin: 'All win',
      lose: 'Lose',
      push: 'Push',
      win: 'Win',
      multiplier: 'Mult',
      handTags: {
        normal: '×1',
        xiDach: '×2',
        nguLinh: '×2 5C',
        xiBan: '×3',
      },
      dealerPreview: 'Dealer delta',
      needPlayers: 'Need at least 2 players (1 dealer + 1 player).',
      summary: (dealer, wins, losses) => `Dealer ${dealer} · ${wins}W / ${losses}L`,
    },
    roundPreview: 'Round preview',
    history: {
      empty: 'No rounds saved yet.\nHead to "Play" to record your first hand!',
      deleteConfirm: 'Remove this round from the scoreboard?',
      deleteBtn: 'Delete',
      justNow: 'Just now',
      clearAll: 'Clear history',
      clearAllConfirm: 'Delete all rounds in this session?',
    },
    settle: {
      title: 'Who pays whom?',
      desc: 'Minimized transfers to settle the entire table.',
      balanced: 'Everyone is even!',
      balancedSub: 'No transfers needed.',
      transfersCount: (n) => `${n} transfer${n === 1 ? '' : 's'}`,
      pays: 'pays',
      paid: 'Paid',
      copySummary: 'Copy summary',
      copied: 'Copied!',
      balancesTitle: 'Player balances',
    },
    players: {
      title: 'Players',
      addPlaceholder: 'New player name...',
      addBtn: 'Add',
      renameHint: 'Tap a name to rename',
      remove: 'Remove',
      minPlayers: 'At least 2 players required',
      maxPlayers: 'Maximum 8 players',
      sessionsTitle: 'Sessions',
      newSession: 'New session',
      newSessionPrompt: 'New session name:',
      defaultSessionName: 'Tết Game Night',
      resetScores: 'Reset session scores',
      resetScoresConfirm: 'Clear all rounds and start back at 0đ?',
      cloudTitle: 'Cloud Sync (Turso DB)',
      cloudSave: 'Save session to DB',
      cloudLoad: 'Load from DB',
      cloudSaving: 'Saving...',
      cloudLoading: 'Loading...',
      cloudSaved: 'Session saved to Turso DB!',
      cloudLoaded: (n) => `Loaded ${n} session${n === 1 ? '' : 's'} from DB.`,
      cloudEmpty: 'No sessions found in DB yet.',
      cloudError: (msg) => `DB error: ${msg}`,
    },
    common: {
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      edit: 'Edit',
      delete: 'Delete',
    },
  },
};
