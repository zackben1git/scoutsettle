import { describe, expect, it } from 'vitest';
import { ExactOncePaymentGuard, evaluatePaymentRequest } from './policy';

const expected = {
  orderId: '67ed1f44-7b77-44ff-9b44-99557bc32d3f',
  providerChainPubkey: '02ABCDEF',
  maxAmountAtomic: '1000000000000000000',
  coinId: 'UCT',
  nowMs: Date.parse('2026-07-28T00:00:00.000Z'),
};

const incoming = {
  requestId: 'request-1',
  senderPubkey: '02abcdef',
  amountAtomic: '1000000000000000000',
  coinId: 'UCT',
  memoOrderId: expected.orderId,
  expiresAt: '2026-07-28T00:01:00.000Z',
};

describe('evaluatePaymentRequest', () => {
  it('allows an exact-budget request', () => {
    expect(evaluatePaymentRequest(expected, incoming)).toEqual({ allowed: true });
  });

  it('rejects one atomic unit over budget without number conversion', () => {
    expect(
      evaluatePaymentRequest(expected, { ...incoming, amountAtomic: '1000000000000000001' }),
    ).toMatchObject({ allowed: false, code: 'OVER_BUDGET' });
  });

  it.each([
    [{ ...incoming, memoOrderId: crypto.randomUUID() }, 'ORDER_MISMATCH'],
    [{ ...incoming, senderPubkey: '03bad' }, 'PROVIDER_MISMATCH'],
    [{ ...incoming, coinId: 'OTHER' }, 'COIN_MISMATCH'],
    [{ ...incoming, amountAtomic: '1.5' }, 'INVALID_AMOUNT'],
    [{ ...incoming, expiresAt: '2026-07-27T23:59:59.000Z' }, 'EXPIRED'],
  ])('rejects unsafe request %#', (request, code) => {
    expect(evaluatePaymentRequest(expected, request)).toMatchObject({ allowed: false, code });
  });
});

describe('ExactOncePaymentGuard', () => {
  it('coalesces the same request and rejects a different request for the order', () => {
    const guard = new ExactOncePaymentGuard();
    expect(guard.reserve(expected.orderId, 'request-1')).toBe('reserved');
    expect(guard.reserve(expected.orderId, 'request-1')).toBe('existing');
    expect(() => guard.reserve(expected.orderId, 'request-2')).toThrow(/already linked/);
  });
});
