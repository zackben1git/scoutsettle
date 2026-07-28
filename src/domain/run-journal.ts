import { z } from 'zod';
import { orderStates, type OrderRecord } from './order';

const JOURNAL_KEY = 'scoutsettle.run-journal.v1';
const recoverableStates = ['settling', 'paid', 'fulfilling'] as const;

export const RunJournalSchema = z.object({
  version: z.literal(1),
  sessionId: z.string().regex(/^[a-f0-9]{8}$/),
  orderId: z.string().uuid(),
  cityId: z.enum(['singapore', 'london', 'tokyo']),
  maxBudgetDisplay: z.string().min(1).max(64),
  state: z.enum(orderStates),
  paymentRequestId: z.string().min(1).max(256).optional(),
  transferId: z.string().min(1).max(256).optional(),
  updatedAt: z.string().datetime(),
});

export type RunJournal = z.infer<typeof RunJournalSchema>;
type JournalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function writeRunJournal(storage: JournalStorage, journal: RunJournal): void {
  storage.setItem(JOURNAL_KEY, JSON.stringify(RunJournalSchema.parse(journal)));
}

export function readRunJournal(storage: JournalStorage): RunJournal | undefined {
  const raw = storage.getItem(JOURNAL_KEY);
  if (!raw) return undefined;
  try {
    return RunJournalSchema.parse(JSON.parse(raw));
  } catch {
    storage.removeItem(JOURNAL_KEY);
    return undefined;
  }
}

export function clearRunJournal(storage: JournalStorage): void {
  storage.removeItem(JOURNAL_KEY);
}

export function isRecoverableJournal(journal: RunJournal): boolean {
  return recoverableStates.includes(journal.state as (typeof recoverableStates)[number])
    && journal.paymentRequestId !== undefined;
}

export function journalOrder(journal: RunJournal): OrderRecord {
  return {
    orderId: journal.orderId,
    state: journal.state,
    paymentRequestId: journal.paymentRequestId,
    transferId: journal.transferId,
  };
}
