import { z } from 'zod';

export const AuditEventSchema = z.object({
  sequence: z.number().int().positive(),
  timestamp: z.string().datetime(),
  actor: z.enum(['reviewer', 'buyer', 'provider', 'network', 'weather']),
  type: z.string().min(1).max(80),
  summary: z.string().min(1).max(240),
  publicIds: z.record(z.string(), z.string().max(256)).optional(),
});

export const ExecutionReceiptSchema = z.object({
  schemaVersion: z.literal(1),
  app: z.literal('ScoutSettle'),
  network: z.literal('Unicity Testnet v2'),
  exportedAt: z.string().datetime(),
  orderId: z.string().uuid(),
  status: z.enum(['completed', 'rejected', 'failed', 'unresolved']),
  events: z.array(AuditEventSchema).max(200),
});

export type AuditEvent = z.infer<typeof AuditEventSchema>;
export type ExecutionReceipt = z.infer<typeof ExecutionReceiptSchema>;

export class AuditTrail {
  private readonly entries: AuditEvent[] = [];

  append(event: Omit<AuditEvent, 'sequence'>): AuditEvent {
    const entry = AuditEventSchema.parse({ ...event, sequence: this.entries.length + 1 });
    this.entries.push(entry);
    return entry;
  }

  snapshot(): readonly AuditEvent[] {
    return this.entries.map((entry) => ({ ...entry, publicIds: entry.publicIds ? { ...entry.publicIds } : undefined }));
  }
}

export function createExecutionReceipt(input: Omit<ExecutionReceipt, 'schemaVersion' | 'app' | 'network' | 'exportedAt'>): ExecutionReceipt {
  return ExecutionReceiptSchema.parse({
    schemaVersion: 1,
    app: 'ScoutSettle',
    network: 'Unicity Testnet v2',
    exportedAt: new Date().toISOString(),
    ...input,
  });
}
