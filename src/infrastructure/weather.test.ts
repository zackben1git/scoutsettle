import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchCurrentWeather } from './weather';

afterEach(() => vi.restoreAllMocks());

describe('fetchCurrentWeather', () => {
  it('maps the allowlisted Open-Meteo response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      current: {
        time: '2026-07-28T10:00',
        temperature_2m: 29.4,
        apparent_temperature: 33.1,
        wind_speed_10m: 7.2,
        weather_code: 2,
      },
    }), { status: 200 }));
    await expect(fetchCurrentWeather('singapore')).resolves.toMatchObject({
      temperatureC: 29.4,
      apparentTemperatureC: 33.1,
      windSpeedKmh: 7.2,
      weatherCode: 2,
      observedAt: '2026-07-28T10:00:00.000Z',
    });
  });

  it('fails closed on malformed data', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    await expect(fetchCurrentWeather('tokyo')).rejects.toThrow();
  });
});
