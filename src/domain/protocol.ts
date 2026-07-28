import { z } from 'zod';

const uuid = z.string().uuid();
const atomicAmount = z.string().regex(/^\d+$/, 'Atomic amount must be an unsigned decimal string');
const coinId = z.string().min(1).max(128);
const nametag = z.string().regex(/^@[a-z0-9][a-z0-9-]{2,31}$/);

export const OrderRequestSchema = z.object({
  kind: z.literal('scoutsettle.order.request'),
  version: z.literal(1),
  orderId: uuid,
  buyerNametag: nametag,
  providerNametag: nametag,
  cityId: z.enum(['singapore', 'london', 'tokyo']),
  maxAmountAtomic: atomicAmount,
  coinId,
  createdAt: z.string().datetime(),
});

export const PaymentMemoSchema = z.object({
  kind: z.literal('scoutsettle.payment.memo'),
  version: z.literal(1),
  orderId: uuid,
  providerNametag: nametag,
});

export const WeatherResultSchema = z.object({
  kind: z.literal('scoutsettle.weather.result'),
  version: z.literal(1),
  orderId: uuid,
  providerNametag: nametag,
  observedAt: z.string().datetime(),
  deliveredAt: z.string().datetime(),
  weather: z.object({
    temperatureC: z.number().finite(),
    apparentTemperatureC: z.number().finite(),
    windSpeedKmh: z.number().finite().nonnegative(),
    weatherCode: z.number().int().nonnegative(),
  }),
  source: z.literal('open-meteo.com'),
});

export type OrderRequest = z.infer<typeof OrderRequestSchema>;
export type PaymentMemo = z.infer<typeof PaymentMemoSchema>;
export type WeatherResult = z.infer<typeof WeatherResultSchema>;

export function parseProtocolMessage(input: string): OrderRequest | WeatherResult {
  const raw: unknown = JSON.parse(input);
  const order = OrderRequestSchema.safeParse(raw);
  if (order.success) return order.data;
  return WeatherResultSchema.parse(raw);
}
