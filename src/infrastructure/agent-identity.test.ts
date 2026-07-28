import { describe, expect, it, vi } from 'vitest';
import { agentStorageConfig, claimNametag } from './agent-identity';

describe('agent identity policy', () => {
  it('isolates buyer and provider storage and device IDs', () => {
    const buyer = agentStorageConfig('deadbeef', 'buyer');
    const provider = agentStorageConfig('deadbeef', 'provider');
    expect(buyer.dbName).not.toBe(provider.dbName);
    expect(buyer.prefix).not.toBe(provider.prefix);
    expect(buyer.deviceId).not.toBe(provider.deviceId);
  });

  it('skips a nametag collision and registers the next bounded candidate', async () => {
    const suffixes = ['collision', 'available'][Symbol.iterator]();
    const isAvailable = vi.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const register = vi.fn().mockResolvedValue(undefined);
    const nametag = await claimNametag(
      undefined,
      'buyer',
      isAvailable,
      register,
      () => suffixes.next().value ?? 'unused',
    );
    expect(nametag).toBe('ss-b-available');
    expect(register).toHaveBeenCalledOnce();
    expect(register).toHaveBeenCalledWith('ss-b-available');
  });
});
