export const orderStates = [
  'draft',
  'discovering',
  'ordered',
  'payment_requested',
  'validating',
  'settling',
  'paid',
  'fulfilling',
  'completed',
  'rejected',
  'failed',
] as const;

export type OrderState = (typeof orderStates)[number];

const legalTransitions: Readonly<Record<OrderState, readonly OrderState[]>> = {
  draft: ['discovering', 'failed'],
  discovering: ['ordered', 'rejected', 'failed'],
  ordered: ['payment_requested', 'rejected', 'failed'],
  payment_requested: ['validating', 'rejected', 'failed'],
  validating: ['settling', 'rejected', 'failed'],
  settling: ['paid', 'failed'],
  paid: ['fulfilling', 'failed'],
  fulfilling: ['completed', 'failed'],
  completed: [],
  rejected: [],
  failed: [],
};

export interface OrderRecord {
  orderId: string;
  state: OrderState;
  paymentRequestId?: string;
  transferId?: string;
  rejectionReason?: string;
}

export function transitionOrder(order: OrderRecord, next: OrderState): OrderRecord {
  if (order.state === next) return order;
  if (!legalTransitions[order.state].includes(next)) {
    throw new Error(`Illegal order transition: ${order.state} -> ${next}`);
  }
  return { ...order, state: next };
}
