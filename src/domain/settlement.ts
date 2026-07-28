import type { ExactOncePaymentGuard } from './policy';

export interface SettlementResult<T> {
  kind: 'paid' | 'reconciled';
  value?: T;
}

export interface SettlementOptions<T> {
  orderId: string;
  paymentRequestId: string;
  guard: ExactOncePaymentGuard;
  pay: () => Promise<T>;
  isPossiblyCommitted: (error: unknown) => boolean;
  resumeOriginal: () => Promise<void>;
}

export async function settleExactlyOnce<T>(options: SettlementOptions<T>): Promise<SettlementResult<T>> {
  options.guard.reserve(options.orderId, options.paymentRequestId);
  try {
    return { kind: 'paid', value: await options.pay() };
  } catch (error) {
    if (!options.isPossiblyCommitted(error)) throw error;
    await options.resumeOriginal();
    return { kind: 'reconciled' };
  }
}
