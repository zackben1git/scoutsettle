import { describe, expect, it, vi } from 'vitest';
import { retryBounded, withTimeout } from './async-policy';

describe('async dependency policy', () => {
  it('times out with an actionable dependency label', async () => {
    vi.useFakeTimers();
    const timed = withTimeout(new Promise<never>(() => undefined), 'Nostr delivery', 20_000);
    const rejection = expect(timed).rejects.toThrow('Nostr delivery timed out after 20s.');
    await vi.advanceTimersByTimeAsync(20_000);
    await rejection;
    vi.useRealTimers();
  });

  it('retries fulfillment once without involving settlement', async () => {
    const operation = vi.fn()
      .mockRejectedValueOnce(new Error('weather unavailable'))
      .mockResolvedValue({ temperatureC: 28 });
    const onRetry = vi.fn();
    const value = await retryBounded(operation, {
      attempts: 2,
      delayMs: 0,
      onRetry,
      sleep: () => Promise.resolve(),
    });
    expect(value).toEqual({ temperatureC: 28 });
    expect(operation).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('stops after the configured retry bound', async () => {
    const operation = vi.fn().mockRejectedValue(new Error('still unavailable'));
    await expect(retryBounded(operation, {
      attempts: 2,
      delayMs: 0,
      sleep: () => Promise.resolve(),
    })).rejects.toThrow('still unavailable');
    expect(operation).toHaveBeenCalledTimes(2);
  });
});
