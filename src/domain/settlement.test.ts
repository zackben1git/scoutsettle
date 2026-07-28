import { describe, expect, it, vi } from 'vitest';
import { ExactOncePaymentGuard } from './policy';
import { settleExactlyOnce } from './settlement';

describe('settleExactlyOnce', () => {
  it('pays once on a normal result', async () => {
    const pay = vi.fn().mockResolvedValue({ transferId: 'transfer-1' });
    const resumeOriginal = vi.fn();
    const result = await settleExactlyOnce({
      orderId: crypto.randomUUID(),
      paymentRequestId: 'request-1',
      guard: new ExactOncePaymentGuard(),
      pay,
      isPossiblyCommitted: () => false,
      resumeOriginal,
    });
    expect(result).toEqual({ kind: 'paid', value: { transferId: 'transfer-1' } });
    expect(pay).toHaveBeenCalledTimes(1);
    expect(resumeOriginal).not.toHaveBeenCalled();
  });

  it('treats certified delivery-pending as paid and never resends', async () => {
    const pay = vi.fn().mockResolvedValue({ transferId: 'transfer-1', deliveryPending: true });
    const result = await settleExactlyOnce({
      orderId: crypto.randomUUID(),
      paymentRequestId: 'request-1',
      guard: new ExactOncePaymentGuard(),
      pay,
      isPossiblyCommitted: () => false,
      resumeOriginal: vi.fn(),
    });
    expect(result).toMatchObject({ kind: 'paid', value: { deliveryPending: true } });
    expect(pay).toHaveBeenCalledOnce();
  });

  it('resumes an indeterminate original without paying again', async () => {
    const uncertain = Object.assign(new Error('proof fetch timed out'), { code: 'CERTIFICATION_UNCONFIRMED' });
    const pay = vi.fn().mockRejectedValue(uncertain);
    const resumeOriginal = vi.fn().mockResolvedValue(undefined);
    const result = await settleExactlyOnce({
      orderId: crypto.randomUUID(),
      paymentRequestId: 'request-1',
      guard: new ExactOncePaymentGuard(),
      pay,
      isPossiblyCommitted: (error) => (error as { code?: string }).code === 'CERTIFICATION_UNCONFIRMED',
      resumeOriginal,
    });
    expect(result.kind).toBe('reconciled');
    expect(pay).toHaveBeenCalledTimes(1);
    expect(resumeOriginal).toHaveBeenCalledTimes(1);
  });

  it('does not resume a clean pre-commit failure', async () => {
    const pay = vi.fn().mockRejectedValue(new Error('insufficient balance'));
    const resumeOriginal = vi.fn();
    await expect(settleExactlyOnce({
      orderId: crypto.randomUUID(),
      paymentRequestId: 'request-1',
      guard: new ExactOncePaymentGuard(),
      pay,
      isPossiblyCommitted: () => false,
      resumeOriginal,
    })).rejects.toThrow('insufficient balance');
    expect(pay).toHaveBeenCalledTimes(1);
    expect(resumeOriginal).not.toHaveBeenCalled();
  });
});
