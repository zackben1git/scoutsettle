import { describe, expect, it } from 'vitest';
import { OrderRequestSchema, WeatherResultSchema, parseProtocolMessage } from './protocol';

describe('protocol schemas', () => {
  it('rejects floating-point token amounts', () => {
    const result = OrderRequestSchema.safeParse({
      kind: 'scoutsettle.order.request',
      version: 1,
      orderId: crypto.randomUUID(),
      buyerNametag: '@buyer-123',
      providerNametag: '@weather-123',
      cityId: 'singapore',
      maxAmountAtomic: '1.25',
      coinId: 'UCT',
      createdAt: new Date().toISOString(),
    });
    expect(result.success).toBe(false);
  });

  it('accepts a structured weather result', () => {
    const result = WeatherResultSchema.safeParse({
      kind: 'scoutsettle.weather.result',
      version: 1,
      orderId: crypto.randomUUID(),
      providerNametag: '@weather-123',
      observedAt: new Date().toISOString(),
      deliveredAt: new Date().toISOString(),
      weather: {
        temperatureC: 30.2,
        apparentTemperatureC: 34.1,
        windSpeedKmh: 8.4,
        weatherCode: 2,
      },
      source: 'open-meteo.com',
    });
    expect(result.success).toBe(true);
  });

  it('rejects an empty or unrelated direct message', () => {
    expect(() => parseProtocolMessage('{}')).toThrow();
    expect(() => parseProtocolMessage('not-json')).toThrow();
  });
});
