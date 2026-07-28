import { describe, expect, it } from 'vitest';
import { transitionOrder, type OrderRecord } from './order';

describe('transitionOrder', () => {
  it('accepts the successful lifecycle', () => {
    const states = [
      'discovering',
      'ordered',
      'payment_requested',
      'validating',
      'settling',
      'paid',
      'fulfilling',
      'completed',
    ] as const;
    let order: OrderRecord = { orderId: crypto.randomUUID(), state: 'draft' };
    for (const state of states) order = transitionOrder(order, state);
    expect(order.state).toBe('completed');
  });

  it('rejects skipping payment', () => {
    const order: OrderRecord = { orderId: crypto.randomUUID(), state: 'ordered' };
    expect(() => transitionOrder(order, 'paid')).toThrow('Illegal order transition');
  });
});
