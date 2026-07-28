import { z } from 'zod';

const WeatherResponseSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    wind_speed_10m: z.number().nonnegative(),
    weather_code: z.number().int().nonnegative(),
  }),
});

export const cities = {
  singapore: { label: 'Singapore', latitude: 1.3521, longitude: 103.8198 },
  london: { label: 'London', latitude: 51.5072, longitude: -0.1276 },
  tokyo: { label: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
} as const;

export type CityId = keyof typeof cities;

export interface WeatherReading {
  observedAt: string;
  temperatureC: number;
  apparentTemperatureC: number;
  windSpeedKmh: number;
  weatherCode: number;
}

export async function fetchCurrentWeather(cityId: CityId, signal?: AbortSignal): Promise<WeatherReading> {
  const city = cities[cityId];
  const params = new URLSearchParams({
    latitude: city.latitude.toString(),
    longitude: city.longitude.toString(),
    current: 'temperature_2m,apparent_temperature,wind_speed_10m,weather_code',
    timezone: 'UTC',
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`Weather service returned HTTP ${response.status}.`);
  const parsed = WeatherResponseSchema.parse(await response.json());
  return {
    observedAt: new Date(parsed.current.time.endsWith('Z') ? parsed.current.time : `${parsed.current.time}Z`).toISOString(),
    temperatureC: parsed.current.temperature_2m,
    apparentTemperatureC: parsed.current.apparent_temperature,
    windSpeedKmh: parsed.current.wind_speed_10m,
    weatherCode: parsed.current.weather_code,
  };
}
