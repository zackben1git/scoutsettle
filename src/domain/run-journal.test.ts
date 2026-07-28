import { describe, expect, it, vi } from 'vitest';
import { clearRunJournal, isRecoverableJournal, journalOrder, readRunJournal, writeRunJournal } from './run-journal';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
    removeItem: vi.fn((key: string) => values.delete(key)),
  };
}

describe('run journal', () => {
  it('round-trips only the allowlisted recovery state', () => {
    const storage = memoryStorage();
    const journal = {
      version: 1 as const,
      sessionId: 'deadbeef',
      orderId: crypto.randomUUID(),
      cityId: 'singapore' as const,
      maxBudgetDisplay: '0.02',
      state: 'settling' as const,
      paymentRequestId: 'request-1',
      updatedAt: new Date().toISOString(),
    };
    writeRunJournal(storage, journal);
    const restored = readRunJournal(storage);
    expect(restored).toEqual(journal);
    expect(restored && isRecoverableJournal(restored)).toBe(true);
    expect(restored && journalOrder(restored)).toMatchObject({
      orderId: journal.orderId,
      state: 'settling',
      paymentRequestId: 'request-1',
    });
    clearRunJournal(storage);
    expect(readRunJournal(storage)).toBeUndefined();
  });

  it('fails closed and removes malformed persisted data', () => {
    const storage = memoryStorage();
    storage.setItem('scoutsettle.run-journal.v1', '{"seed":"must-not-survive"}');
    expect(readRunJournal(storage)).toBeUndefined();
    expect(storage.removeItem).toHaveBeenCalledOnce();
  });

  it('does not offer recovery before value initiation', () => {
    expect(isRecoverableJournal({
      version: 1,
      sessionId: 'deadbeef',
      orderId: crypto.randomUUID(),
      cityId: 'singapore',
      maxBudgetDisplay: '0.02',
      state: 'validating',
      updatedAt: new Date().toISOString(),
    })).toBe(false);
  });
});
