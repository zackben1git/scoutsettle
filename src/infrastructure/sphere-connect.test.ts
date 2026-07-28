import type { PublicIdentity } from '@unicitylabs/sphere-sdk/connect';
import type { AutoConnectConfig, AutoConnectResult } from '@unicitylabs/sphere-sdk/connect/browser';
import { describe, expect, it, vi } from 'vitest';
import { SphereViewerConnection, VIEWER_PERMISSIONS, type SphereViewerState } from './sphere-connect';

const alice: PublicIdentity = { chainPubkey: 'alice-key', directAddress: 'DIRECT://alice', nametag: 'alice' };
const bob: PublicIdentity = { chainPubkey: 'bob-key', directAddress: 'DIRECT://bob', nametag: 'bob' };

function fakeConnection() {
  const handlers = new Map<string, Set<(data: unknown) => void>>();
  let identity = alice;
  let locked = false;
  let connected = true;
  const disconnect = vi.fn(() => {
    connected = false;
    return Promise.resolve();
  });
  const client = {
    get isConnected() { return connected; },
    get walletIdentity() { return identity; },
    get walletLocked() { return locked; },
    on(event: string, handler: (data: unknown) => void) {
      const eventHandlers = handlers.get(event) ?? new Set();
      eventHandlers.add(handler);
      handlers.set(event, eventHandlers);
      return () => {
        eventHandlers.delete(handler);
      };
    },
  } as unknown as AutoConnectResult['client'];
  const result: AutoConnectResult = {
    client,
    connection: { sessionId: 'session-1', permissions: [...VIEWER_PERMISSIONS], identity: alice },
    transport: 'extension',
    disconnect,
  };
  return {
    result,
    disconnect,
    emit(event: string, data: unknown = {}) {
      if (event === 'wallet:locked') locked = true;
      if (event === 'wallet:unlocked') locked = false;
      if (event === 'identity:changed' && data && typeof data === 'object' && 'chainPubkey' in data) identity = data as PublicIdentity;
      for (const handler of handlers.get(event) ?? []) handler(data);
    },
  };
}

describe('SphereViewerConnection', () => {
  it('auto-connects silently with identity-only permission and the Testnet v2 network', async () => {
    const fake = fakeConnection();
    let config: AutoConnectConfig | undefined;
    const states: SphereViewerState[] = [];
    const viewer = new SphereViewerConnection((state) => states.push(state), {
      connect: (value) => {
        config = value;
        return Promise.resolve(fake.result);
      },
      detect: () => 'extension',
      storage: localStorage,
      appUrl: 'https://example.com/scoutsettle/',
      iconUrl: 'https://example.com/logo.png',
    });

    await viewer.autoConnect();

    expect(config?.silent).toBe(true);
    expect(config?.permissions).toEqual(['identity:read']);
    expect(config?.permissions).toEqual(VIEWER_PERMISSIONS);
    expect(config?.network).toEqual({ id: 4, name: 'testnet2' });
    expect(states.at(-1)).toMatchObject({ status: 'connected', identity: alice, transport: 'extension' });
    expect(localStorage.getItem('scoutsettle:sphere-connect-session')).toBe('session-1');
  });

  it('does not open a popup during page-load auto-connect', async () => {
    localStorage.setItem('scoutsettle:sphere-connect-session', 'existing-session');
    const gateway = vi.fn(() => Promise.resolve(fakeConnection().result));
    const viewer = new SphereViewerConnection(() => undefined, {
      connect: gateway,
      detect: () => 'popup',
      storage: localStorage,
    });

    await viewer.autoConnect();

    expect(gateway).not.toHaveBeenCalled();
    expect(viewer.current).toEqual({ status: 'disconnected' });
  });

  it('updates identity, preserves the session while locked, and resumes on unlock', async () => {
    const fake = fakeConnection();
    const states: SphereViewerState[] = [];
    const viewer = new SphereViewerConnection((state) => states.push(state), {
      connect: () => Promise.resolve(fake.result),
      detect: () => 'extension',
      storage: localStorage,
    });
    await viewer.connect();

    fake.emit('identity:changed', bob);
    expect(states.at(-1)).toMatchObject({ status: 'connected', identity: bob });
    fake.emit('wallet:locked');
    expect(states.at(-1)).toMatchObject({ status: 'locked', identity: bob });
    expect(localStorage.getItem('scoutsettle:sphere-connect-session')).toBe('session-1');
    fake.emit('wallet:unlocked', { identity: alice });
    expect(states.at(-1)).toMatchObject({ status: 'connected', identity: alice });
  });

  it('clears the resumable session when the wallet disconnects', async () => {
    const fake = fakeConnection();
    const states: SphereViewerState[] = [];
    const viewer = new SphereViewerConnection((state) => states.push(state), {
      connect: () => Promise.resolve(fake.result),
      detect: () => 'extension',
      storage: localStorage,
    });
    await viewer.connect();

    fake.emit('wallet:disconnected');

    expect(states.at(-1)).toEqual({ status: 'disconnected' });
    expect(localStorage.getItem('scoutsettle:sphere-connect-session')).toBeNull();
  });
});
