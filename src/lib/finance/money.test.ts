import { describe, expect, it } from 'vite-plus/test';
import { formatCents, parseMoneyInput, toCents } from './money';

describe('toCents', () => {
  it('rounds float dollars to integer cents', () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(4836)).toBe(483600);
    expect(toCents(3814.25)).toBe(381425);
    expect(toCents(-55.5)).toBe(-5550);
  });
});

describe('formatCents', () => {
  it('formats cents as dollars', () => {
    expect(formatCents(483600)).toBe('$4,836.00');
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(-5550)).toBe('-$55.50');
  });

  it('optionally signs positive values', () => {
    expect(formatCents(7550, { signed: true })).toBe('+$75.50');
    expect(formatCents(-7550, { signed: true })).toBe('-$75.50');
    expect(formatCents(0, { signed: true })).toBe('$0.00');
  });
});

describe('parseMoneyInput', () => {
  it('parses user input into cents', () => {
    expect(parseMoneyInput('20')).toBe(2000);
    expect(parseMoneyInput('$1,234.5')).toBe(123450);
    expect(parseMoneyInput(' 0.1 ')).toBe(10);
  });

  it('returns NaN when there is no number', () => {
    expect(parseMoneyInput('')).toBeNaN();
    expect(parseMoneyInput('abc')).toBeNaN();
  });
});
