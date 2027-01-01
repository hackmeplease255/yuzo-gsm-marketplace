import type { DepositLike, WalletRow, WalletSummary } from "../types";

/**
 * Derives wallet overview figures from real rows only:
 * - available / locked / total deposits / total spending come from `wallets`
 * - pending deposits sum the customer's real pending deposit_requests
 */
export function buildWalletSummary(
  wallet: Pick<WalletRow, "available" | "locked" | "total_deposits" | "total_spent">,
  deposits: readonly DepositLike[],
): WalletSummary {
  let pendingAmount = 0;
  let pendingCount = 0;
  let approvedDepositCount = 0;
  let rejectedDepositCount = 0;
  for (const deposit of deposits) {
    if (deposit.status === "pending") {
      pendingAmount += Number(deposit.amount) || 0;
      pendingCount += 1;
    } else if (deposit.status === "approved") {
      approvedDepositCount += 1;
    } else if (deposit.status === "rejected") {
      rejectedDepositCount += 1;
    }
  }
  return {
    available: Number(wallet.available) || 0,
    locked: Number(wallet.locked) || 0,
    totalDeposits: Number(wallet.total_deposits) || 0,
    totalSpent: Number(wallet.total_spent) || 0,
    pendingAmount,
    pendingCount,
    approvedDepositCount,
    rejectedDepositCount,
  };
}

/** Returns pending Fimi Pay deposits that are worth tracking automatically. */
export function trackablePendingDepositIds(
  deposits: readonly DepositLike[],
  knownFimipayMethods: ReadonlySet<string>,
  options: { now?: number; returnedId?: string | null; maxAgeMs?: number; limit?: number } = {},
): string[] {
  const now = options.now ?? Date.now();
  const maxAgeMs = options.maxAgeMs ?? 2 * 60 * 60 * 1000;
  const limit = options.limit ?? 6;
  const ids: string[] = [];
  for (const deposit of deposits) {
    if (ids.length >= limit) break;
    if (deposit.status !== "pending") continue;
    if (!knownFimipayMethods.has(deposit.method)) continue;
    const isReturned = Boolean(options.returnedId && deposit.id === options.returnedId);
    const created = Date.parse(deposit.created_at);
    const isRecent =
      Number.isFinite(created) && now - created < maxAgeMs && now - created >= -60_000;
    if (isReturned || isRecent) ids.push(deposit.id);
  }
  if (options.returnedId && !ids.includes(options.returnedId)) {
    const returned = deposits.find((d) => d.id === options.returnedId);
    if (returned?.status === "pending" && knownFimipayMethods.has(returned.method)) {
      ids.unshift(returned.id);
    }
  }
  return ids;
}
