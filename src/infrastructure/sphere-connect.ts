import {
  PERMISSION_SCOPES,
  WALLET_EVENTS,
  type PublicIdentity,
} from '@unicitylabs/sphere-sdk/connect';
import {
  autoConnect,
  detectTransport,
  type AutoConnectConfig,
  type AutoConnectResult,
  type DetectedTransport,
} from '@unicitylabs/sphere-sdk/connect/browser';

const SESSION_KEY = 'scoutsettle:sphere-connect-session';
const WALLET_URL = 'https://sphere.unicity.network';

export const VIEWER_PERMISSIONS = [PERMISSION_SCOPES.IDENTITY_READ];

export type SphereViewerStatus = 'disconnected' | 'connecting' | 'connected' | 'locked' | 'error';

export interface SphereViewerState {
  status: SphereViewerStatus;
  identity?: PublicIdentity;
  transport?: DetectedTransport;
  error?: string;
}

export const initialSphereViewerState: SphereViewerState = { status: 'disconnected' };

type ConnectGateway = (config: AutoConnectConfig) => Promise<AutoConnectResult>;

interface SphereViewerOptions {
  connect?: ConnectGateway;
  detect?: () => DetectedTransport;
  storage?: Storage;
  appUrl?: string;
  iconUrl?: string;
}

function publicIdentity(value: unknown, fallback: PublicIdentity | null): PublicIdentity | undefined {
  if (value && typeof value === 'object') {
    const candidate = 'identity' in value ? value.identity : value;
    if (candidate && typeof candidate === 'object' && 'chainPubkey' in candidate && typeof candidate.chainPubkey === 'string') {
      return candidate as PublicIdentity;
    }
  }
  return fallback ?? undefined;
}

function readableError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/popup/i.test(message) && /block/i.test(message)) return 'Sphere popup was blocked. Allow popups and try again.';
  if (/did not respond in time/i.test(message)) return 'Sphere wallet did not respond. Check the popup and try again.';
  if (/rejected|refused/i.test(message)) return 'Sphere connection was not approved.';
  return message;
}

export class SphereViewerConnection {
  private readonly update: (state: SphereViewerState) => void;
  private readonly gateway: ConnectGateway;
  private readonly detect: () => DetectedTransport;
  private readonly storage: Storage;
  private readonly appUrl: string;
  private readonly iconUrl: string;
  private active?: AutoConnectResult;
  private pending?: Promise<void>;
  private unsubscribers: Array<() => void> = [];
  private state: SphereViewerState = initialSphereViewerState;

  constructor(update: (state: SphereViewerState) => void, options: SphereViewerOptions = {}) {
    this.update = update;
    this.gateway = options.connect ?? autoConnect;
    this.detect = options.detect ?? detectTransport;
    this.storage = options.storage ?? window.localStorage;
    this.appUrl = options.appUrl ?? window.location.href.split('#')[0];
    this.iconUrl = options.iconUrl ?? new URL('brand/scoutsettle-logo.png', document.baseURI).href;
  }

  get current(): SphereViewerState {
    return this.state;
  }

  async autoConnect(): Promise<void> {
    const resumeSessionId = this.storage.getItem(SESSION_KEY) ?? undefined;
    if (this.detect() === 'popup' && !resumeSessionId) return;
    await this.open(true);
  }

  async connect(): Promise<void> {
    await this.open(false);
  }

  async disconnect(): Promise<void> {
    const active = this.active;
    this.releaseListeners();
    this.active = undefined;
    this.storage.removeItem(SESSION_KEY);
    if (active) await active.disconnect();
    this.setState(initialSphereViewerState);
  }

  private async open(silent: boolean): Promise<void> {
    if (this.pending) return this.pending;
    if (this.active?.client.isConnected) return;

    const operation = this.connectInternal(silent).finally(() => {
      this.pending = undefined;
    });
    this.pending = operation;
    return operation;
  }

  private async connectInternal(silent: boolean): Promise<void> {
    this.setState({ status: 'connecting' });
    try {
      const result = await this.gateway({
        dapp: {
          name: 'ScoutSettle',
          description: 'Autonomous service procurement on Unicity Testnet v2',
          icon: this.iconUrl,
          url: this.appUrl,
        },
        walletUrl: WALLET_URL,
        permissions: [...VIEWER_PERMISSIONS],
        silent,
        network: { id: 4, name: 'testnet2' },
        resumeSessionId: this.storage.getItem(SESSION_KEY) ?? undefined,
      });

      this.active = result;
      this.storage.setItem(SESSION_KEY, result.connection.sessionId);
      this.bindEvents(result);
      this.setState({
        status: result.connection.locked ? 'locked' : 'connected',
        identity: result.connection.identity,
        transport: result.transport,
      });
    } catch (error) {
      this.active = undefined;
      if (silent) {
        this.storage.removeItem(SESSION_KEY);
        this.setState(initialSphereViewerState);
      } else {
        this.setState({ status: 'error', error: readableError(error) });
      }
    }
  }

  private bindEvents(result: AutoConnectResult): void {
    this.releaseListeners();
    const { client } = result;
    this.unsubscribers = [
      client.on(WALLET_EVENTS.IDENTITY_CHANGED, (data) => {
        this.setState({
          status: client.walletLocked ? 'locked' : 'connected',
          identity: publicIdentity(data, client.walletIdentity),
          transport: result.transport,
        });
      }),
      client.on(WALLET_EVENTS.LOCKED, () => {
        this.setState({ ...this.state, status: 'locked', error: undefined });
      }),
      client.on(WALLET_EVENTS.UNLOCKED, (data) => {
        this.setState({
          status: 'connected',
          identity: publicIdentity(data, client.walletIdentity) ?? this.state.identity,
          transport: result.transport,
        });
      }),
      client.on(WALLET_EVENTS.DISCONNECTED, () => {
        this.releaseListeners();
        this.active = undefined;
        this.storage.removeItem(SESSION_KEY);
        this.setState(initialSphereViewerState);
      }),
    ];
  }

  private releaseListeners(): void {
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.unsubscribers = [];
  }

  private setState(state: SphereViewerState): void {
    this.state = state;
    this.update(state);
  }
}
