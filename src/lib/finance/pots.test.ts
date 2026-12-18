import { describe, expect, it } from 'vite-plus/test';
import { applyDelete, applyDeposit, applyWithdraw } from './pots';

const pot = { total: 15900 };
const balance = { current: 483600 };

describe('applyDeposit', () => {
  it('moves money from the balance into the pot', () => {
    expect(applyDeposit(pot, balance, 10000)).toEqual({
      total: 25900,
      current: 473600,
    });
  });

  it('allows depositing the whole balance', () => {
    expect(applyDeposit(pot, balance, 483600).current).toBe(0);
  });

  it('rejects non-positive amounts', () => {
    expect(() => applyDeposit(pot, balance, 0)).toThrow(/positive/);
    expect(() => applyDeposit(pot, balance, -1)).toThrow(/positive/);
    expect(() => applyDeposit(pot, balance, 1.5)).toThrow(/positive/);
  });

  it('rejects more than the current balance', () => {
    expect(() => applyDeposit(pot, balance, 483601)).toThrow(
      'Amount exceeds the current balance.',
    );
  });
});

describe('applyWithdraw', () => {
  it('moves money from the pot back to the balance', () => {
    expect(applyWithdraw(pot, balance, 5900)).toEqual({
      total: 10000,
      current: 489500,
    });
  });

  it('rejects non-positive amounts', () => {
    expect(() => applyWithdraw(pot, balance, 0)).toThrow(/positive/);
  });

  it('rejects more than the pot total', () => {
    expect(() => applyWithdraw(pot, balance, 15901)).toThrow(
      'Amount exceeds the money saved in this pot.',
    );
  });
});

describe('applyDelete', () => {
  it('returns the pot total to the balance', () => {
    expect(applyDelete(pot, balance)).toEqual({ current: 499500 });
  });
});
