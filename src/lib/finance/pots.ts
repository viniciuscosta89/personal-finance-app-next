/**
 * Pure balance rules for pots. All amounts are integer cents. Each function
 * returns the new values or throws an `Error` with a user-facing message.
 */

type PotTotal = { total: number };
type BalanceCurrent = { current: number };

export type PotBalanceChange = {
  /** New pot total (cents). */
  total: number;
  /** New current balance (cents). */
  current: number;
};

function assertPositiveCents(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('Amount must be a positive number of cents.');
  }
}

/** Moves `amount` from the current balance into the pot. */
export function applyDeposit(
  pot: PotTotal,
  balance: BalanceCurrent,
  amount: number,
): PotBalanceChange {
  assertPositiveCents(amount);
  if (amount > balance.current) {
    throw new Error('Amount exceeds the current balance.');
  }
  return { total: pot.total + amount, current: balance.current - amount };
}

/** Moves `amount` from the pot back into the current balance. */
export function applyWithdraw(
  pot: PotTotal,
  balance: BalanceCurrent,
  amount: number,
): PotBalanceChange {
  assertPositiveCents(amount);
  if (amount > pot.total) {
    throw new Error('Amount exceeds the money saved in this pot.');
  }
  return { total: pot.total - amount, current: balance.current + amount };
}

/** Deleting a pot returns everything saved in it to the current balance. */
export function applyDelete(
  pot: PotTotal,
  balance: BalanceCurrent,
): { current: number } {
  return { current: balance.current + pot.total };
}
