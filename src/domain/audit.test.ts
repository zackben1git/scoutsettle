import { describe, expect, it } from 'vitest';
import { AuditTrail, createExecutionReceipt, ExecutionReceiptSchema } from './audit';

describe('execution receipt', () => {
  it('exports only the allowlisted schema', () => {
    const audit = new AuditTrail();
    audit.append({
      timestamp: new Date().toISOString(),
      actor: 'buyer',
      type: 'payment.completed',
      summary: 'Payment completed exactly once.',
      publicIds: { transferId: 'transfer-public' },
    });
    const receipt = createExecutionReceipt({
      orderId: crypto.randomUUID(),
      status: 'completed',
      events: [...audit.snapshot()],
    });
    expect(ExecutionReceiptSchema.parse(receipt)).toEqual(receipt);
    expect(JSON.stringify(receipt)).not.toMatch(/mnemonic|privateKey|seed/i);
  });
});
