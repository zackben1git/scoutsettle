import { describe, expect, it } from 'vitest';
import { formatAtomicAmount, parseDecimalAmount } from './amount';

describe('token amount conversion', () => {
  it('converts decimals without floating point', () => {
    expect(parseDecimalAmount('0.01', 18)).toBe('10000000000000000');
    expect(parseDecimalAmount('1.000001', 6)).toBe('1000001');
  });

  it('rejects excess precision and exponent notation', () => {
    expect(() => parseDecimalAmount('0.0000001', 6)).toThrow(/at most 6/);
    expect(() => parseDecimalAmount('1e3', 18)).toThrow(/positive decimal/);
  });

  it('formats an atomic amount for display', () => {
    expect(formatAtomicAmount('1234500000000000000', 18)).toBe('1.2345');
  });
});
