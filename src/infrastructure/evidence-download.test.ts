import { describe, expect, it, vi } from 'vitest';
import { createExecutionReceipt } from '../domain/audit';
import { downloadExecutionReceipt } from './evidence-download';

describe('evidence download', () => {
  it('creates one redacted JSON download with a correlated filename', async () => {
    const orderId = crypto.randomUUID();
    const receipt = createExecutionReceipt({
      orderId,
      status: 'completed',
      events: [{
        sequence: 1,
        timestamp: new Date().toISOString(),
        actor: 'network',
        type: 'payment.completed',
        summary: 'Payment completed exactly once.',
        publicIds: { transferId: 'public-transfer-id' },
      }],
    });
    const click = vi.fn();
    const anchor = { href: '', download: '', click } as unknown as HTMLAnchorElement;
    const documentRef = { createElement: vi.fn(() => anchor) } as unknown as Document;
    const createdBlobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      createdBlobs.push(blob);
      return 'blob:scoutsettle-evidence';
    });
    const revokeObjectURL = vi.fn();

    downloadExecutionReceipt(receipt, documentRef, { createObjectURL, revokeObjectURL });

    expect(anchor.download).toBe(`scoutsettle-${orderId}.json`);
    expect(anchor.href).toBe('blob:scoutsettle-evidence');
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:scoutsettle-evidence');
    const blob = createdBlobs[0];
    expect(blob).toBeDefined();
    if (!blob) throw new Error('Expected one exported Blob.');
    expect(blob).toBeInstanceOf(Blob);
    const raw = await blob.text();
    expect(JSON.parse(raw)).toEqual(receipt);
    expect(raw).not.toMatch(/mnemonic|privateKey|seed/i);
  });
});
