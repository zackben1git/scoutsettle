export interface ExpectedPayment {
  orderId: string;
  providerChainPubkey: string;
  maxAmountAtomic: string;
  coinId: string;
  nowMs: number;
}

export interface IncomingPaymentRequestView {
  requestId: string;
  senderPubkey: string;
  amountAtomic: string;
  coinId: string;
  expiresAt?: string;
  memoOrderId: string;
}

export type PaymentDecision =
  | { allowed: true }
  | {
      allowed: false;
      code: 'ORDER_MISMATCH' | 'PROVIDER_MISMATCH' | 'COIN_MISMATCH' | 'OVER_BUDGET' | 'EXPIRED' | 'INVALID_AMOUNT';
      reason: string;
    };

function parseAtomicAmount(value: string): bigint | null {
  if (!/^\d+$/.test(value)) return null;
  try {
    return BigInt(value);
  } catch {
    return null;
  }
}

export function evaluatePaymentRequest(
  expected: ExpectedPayment,
  incoming: IncomingPaymentRequestView,
): PaymentDecision {
  if (incoming.memoOrderId !== expected.orderId) {
    return { allowed: false, code: 'ORDER_MISMATCH', reason: 'Payment request is linked to another order.' };
  }
  if (incoming.senderPubkey.toLowerCase() !== expected.providerChainPubkey.toLowerCase()) {
    return { allowed: false, code: 'PROVIDER_MISMATCH', reason: 'Payment recipient does not match the selected provider.' };
  }
  if (incoming.coinId !== expected.coinId) {
    return { allowed: false, code: 'COIN_MISMATCH', reason: 'Payment currency does not match the buyer policy.' };
  }
  const requested = parseAtomicAmount(incoming.amountAtomic);
  const maximum = parseAtomicAmount(expected.maxAmountAtomic);
  if (requested === null || maximum === null) {
    return { allowed: false, code: 'INVALID_AMOUNT', reason: 'Payment amount is not an exact atomic integer.' };
  }
  if (requested > maximum) {
    return { allowed: false, code: 'OVER_BUDGET', reason: 'Provider price exceeds the configured maximum.' };
  }
  if (incoming.expiresAt !== undefined) {
    const expiresAt = Date.parse(incoming.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= expected.nowMs) {
      return { allowed: false, code: 'EXPIRED', reason: 'Payment request is expired or has an invalid expiry.' };
    }
  }
  return { allowed: true };
}

export class ExactOncePaymentGuard {
  private readonly initiated = new Map<string, string>();

  reserve(orderId: string, paymentRequestId: string): 'reserved' | 'existing' {
    const existing = this.initiated.get(orderId);
    if (existing !== undefined) {
      if (existing !== paymentRequestId) {
        throw new Error(`Order ${orderId} is already linked to payment request ${existing}`);
      }
      return 'existing';
    }
    this.initiated.set(orderId, paymentRequestId);
    return 'reserved';
  }

  get(orderId: string): string | undefined {
    return this.initiated.get(orderId);
  }
}
