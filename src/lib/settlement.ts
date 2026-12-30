import type { Player, RoundEntry, SettlementTransfer } from '../types';

/**
 * Compute each player's net balance from all rounds in the session.
 */
export function computeBalances(
  players: Player[],
  rounds: RoundEntry[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const p of players) {
    balances[p.id] = 0;
  }
  for (const r of rounds) {
    for (const [playerId, delta] of Object.entries(r.deltas)) {
      balances[playerId] = (balances[playerId] ?? 0) + delta;
    }
  }
  return balances;
}

/**
 * Greedy min-cash-flow algorithm to settle all debts with the fewest transfers.
 * Guarantees exact settlement when sum of balances == 0.
 */
export function computeSettlementTransfers(
  players: Player[],
  balances: Record<string, number>
): SettlementTransfer[] {
  const nameMap = new Map(players.map((p) => [p.id, p.name]));

  const debtors: Array<{ id: string; amount: number }> = [];
  const creditors: Array<{ id: string; amount: number }> = [];

  for (const [id, bal] of Object.entries(balances)) {
    const rounded = Math.round(bal);
    if (rounded < 0) {
      debtors.push({ id, amount: -rounded });
    } else if (rounded > 0) {
      creditors.push({ id, amount: rounded });
    }
  }

  // Sort largest first for fewer transfers
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmt = Math.min(debtor.amount, creditor.amount);

    if (transferAmt > 0) {
      const fromName = nameMap.get(debtor.id) ?? '?';
      const toName = nameMap.get(creditor.id) ?? '?';
      transfers.push({
        id: `${debtor.id}->${creditor.id}:${transferAmt}`,
        fromId: debtor.id,
        fromName,
        toId: creditor.id,
        toName,
        amount: transferAmt,
      });
    }

    debtor.amount -= transferAmt;
    creditor.amount -= transferAmt;

    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return transfers;
}
