import { describe, expect, it } from 'vitest';
import { ReplayGuard } from './replay';

describe('ReplayGuard', () => {
  it('accepts each order and result once while keeping their scopes independent', () => {
    const guard = new ReplayGuard();
    const orderId = crypto.randomUUID();
    expect(guard.accept('order', orderId)).toBe(true);
    expect(guard.accept('order', orderId)).toBe(false);
    expect(guard.accept('result', orderId)).toBe(true);
    expect(guard.accept('result', orderId)).toBe(false);
  });
});
