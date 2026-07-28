import {
  Sphere,
  isSphereError,
  type DirectMessage,
  type IncomingPaymentRequest,
} from '@unicitylabs/sphere-sdk';
import { createBrowserProviders } from '@unicitylabs/sphere-sdk/impl/browser';
import { createWalletApiProviders } from '@unicitylabs/sphere-sdk/impl/shared/wallet-api';
import { AuditTrail, createExecutionReceipt, type AuditEvent, type ExecutionReceipt } from '../domain/audit';
import { parseDecimalAmount } from '../domain/amount';
import { transitionOrder, type OrderRecord, type OrderState } from '../domain/order';
import { ExactOncePaymentGuard, evaluatePaymentRequest } from '../domain/policy';
import { ReplayGuard } from '../domain/replay';
import {
  clearRunJournal,
  isRecoverableJournal,
  journalOrder,
  readRunJournal,
  writeRunJournal,
  type RunJournal,
} from '../domain/run-journal';
import { settleExactlyOnce } from '../domain/settlement';
import {
  OrderRequestSchema,
  PaymentMemoSchema,
  WeatherResultSchema,
  parseProtocolMessage,
  type OrderRequest,
  type WeatherResult,
} from '../domain/protocol';
import { cities, fetchCurrentWeather, type CityId } from './weather';
import { retryBounded, withTimeout } from './async-policy';
import { agentStorageConfig, claimNametag, type AgentRole } from './agent-identity';

const TESTNET_API_KEY = 'sk_ddc3cfcc001e4a28ac3fad7407f99590';
const WALLET_API_URL = 'https://wallet-api.unicity.network';
const UCT_COIN_ID = '455ad8720656b08e8dbd5bac1f3c73eeea5431565f6c1c3af742b1aa12d41d89';
const UCT_DECIMALS = 18;
const SERVICE_PRICE_ATOMIC = parseDecimalAmount('0.01', UCT_DECIMALS);
const STARTING_BALANCE_ATOMIC = parseDecimalAmount('1', UCT_DECIMALS);
const TIMEOUT_MS = 20_000;

export type RuntimeStatus = 'idle' | 'running' | 'completed' | 'rejected' | 'failed' | 'unresolved';
export type HealthState = 'pending' | 'ok' | 'error';
export type DependencyName = 'identity' | 'market' | 'messaging' | 'payment' | 'weather';

export interface PublicIdentity {
  nametag: string;
  chainPubkey: string;
  directAddress: string;
}

export interface RuntimeView {
  status: RuntimeStatus;
  phase: string;
  order?: OrderRecord;
  buyer?: PublicIdentity;
  provider?: PublicIdentity;
  intentId?: string;
  result?: WeatherResult;
  events: readonly AuditEvent[];
  error?: string;
  receipt?: ExecutionReceipt;
  health: Record<DependencyName, HealthState>;
}

export type RuntimeListener = (view: RuntimeView) => void;

interface AgentContext {
  sphere: Sphere;
  identity: PublicIdentity;
}

function safeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function randomSuffix(): string {
  return crypto.randomUUID().replaceAll('-', '').slice(0, 8);
}

function waitForSignal<T>(subscribe: (resolve: (value: T) => void) => () => void, label: string): Promise<T> {
  return withTimeout(
    new Promise<T>((resolve) => {
      const unsubscribe = subscribe((value) => {
        unsubscribe();
        resolve(value);
      });
    }),
    label,
    TIMEOUT_MS,
  );
}

export class ScoutSettleLiveRuntime {
  private readonly listener: RuntimeListener;
  private readonly audit = new AuditTrail();
  private readonly paymentGuard = new ExactOncePaymentGuard();
  private readonly replayGuard = new ReplayGuard();
  private buyer?: AgentContext;
  private provider?: AgentContext;
  private order?: OrderRecord;
  private view: RuntimeView = {
    status: 'idle',
    phase: 'Ready',
    events: [],
    health: { identity: 'pending', market: 'pending', messaging: 'pending', payment: 'pending', weather: 'pending' },
  };
  private intentId?: string;
  private journal?: RunJournal;

  constructor(listener: RuntimeListener) {
    this.listener = listener;
  }

  snapshot(): RuntimeView {
    return this.view;
  }

  private emit(patch: Partial<RuntimeView>): void {
    this.view = {
      ...this.view,
      ...patch,
      order: this.order,
      buyer: this.buyer?.identity,
      provider: this.provider?.identity,
      intentId: this.intentId,
      events: this.audit.snapshot(),
    };
    this.listener(this.view);
  }

  private log(actor: AuditEvent['actor'], type: string, summary: string, publicIds?: Record<string, string>): void {
    this.audit.append({ timestamp: new Date().toISOString(), actor, type, summary, publicIds });
    this.emit({});
  }

  private health(name: DependencyName, state: HealthState): void {
    this.emit({ health: { ...this.view.health, [name]: state } });
  }

  private transition(next: OrderState, phase: string): void {
    if (!this.order) throw new Error('Order is not initialized.');
    this.order = transitionOrder(this.order, next);
    this.persistJournal();
    this.emit({ phase });
  }

  private persistJournal(): void {
    if (!this.journal || !this.order) return;
    this.journal = {
      ...this.journal,
      state: this.order.state,
      paymentRequestId: this.order.paymentRequestId,
      transferId: this.order.transferId,
      updatedAt: new Date().toISOString(),
    };
    writeRunJournal(localStorage, this.journal);
  }

  private async createAgent(role: AgentRole, sessionId: string): Promise<AgentContext> {
    const isolation = agentStorageConfig(sessionId, role);
    const base = createBrowserProviders({
      network: 'testnet',
      storage: {
        dbName: isolation.dbName,
        prefix: isolation.prefix,
      },
      oracle: { apiKey: TESTNET_API_KEY },
      market: true,
    });
    const providers = createWalletApiProviders(base, {
      baseUrl: WALLET_API_URL,
      network: 'testnet2',
      deviceId: isolation.deviceId,
    });
    const { sphere } = await Sphere.init({
      ...providers,
      network: 'testnet',
      autoGenerate: true,
      market: true,
      communications: { cacheMessages: true },
      discoverAddresses: false,
    });

    const nametag = await claimNametag(
      sphere.identity?.nametag,
      role,
      (candidate) => sphere.isNametagAvailable(candidate),
      (candidate) => sphere.registerNametag(candidate),
      randomSuffix,
    );
    const identity = sphere.identity;
    if (!identity || !nametag || !identity.chainPubkey || !identity.directAddress) {
      throw new Error(`Could not initialize a public identity for ${role}.`);
    }
    return {
      sphere,
      identity: {
        nametag: `@${nametag.replace(/^@/, '')}`,
        chainPubkey: identity.chainPubkey,
        directAddress: identity.directAddress,
      },
    };
  }

  async run(cityId: CityId, maxBudgetDisplay: string): Promise<RuntimeView> {
    if (this.view.status === 'running') return this.view;
    const orderId = crypto.randomUUID();
    const maxAmountAtomic = parseDecimalAmount(maxBudgetDisplay, UCT_DECIMALS);
    const sessionId = randomSuffix();
    this.order = { orderId, state: 'draft' };
    this.journal = {
      version: 1,
      sessionId,
      orderId,
      cityId,
      maxBudgetDisplay,
      state: 'draft',
      updatedAt: new Date().toISOString(),
    };
    this.persistJournal();
    this.emit({ status: 'running', phase: 'Initializing isolated agents', error: undefined, result: undefined, receipt: undefined });
    this.log('reviewer', 'goal.created', `Buy a ${cities[cityId].label} weather report within ${maxBudgetDisplay} UCT.`, { orderId });

    try {
      [this.buyer, this.provider] = await Promise.all([
        this.createAgent('buyer', sessionId),
        this.createAgent('provider', sessionId),
      ]);
      this.emit({ phase: 'Funding buyer on Testnet v2' });
      this.log('network', 'identity.ready', 'Buyer and provider identities are isolated and published.', {
        buyer: this.buyer.identity.chainPubkey,
        provider: this.provider.identity.chainPubkey,
      });
      this.health('identity', 'ok');

      const mint = await this.buyer.sphere.payments.mintFungibleToken(UCT_COIN_ID, BigInt(STARTING_BALANCE_ATOMIC));
      if (!mint.success) throw new Error(`Testnet mint failed: ${mint.error}`);
      this.log('network', 'buyer.funded', 'Self-minted 1 test UCT for the buyer.', { tokenId: mint.tokenId });

      this.transition('discovering', 'Publishing and discovering service intent');
      const market = this.provider.sphere.market;
      if (!market || !this.buyer.sphere.market) throw new Error('Sphere market module is unavailable.');
      const posted = await market.postIntent({
        description: `ScoutSettle weather report service for session ${sessionId}. Current conditions for supported cities, delivered after Testnet v2 payment.`,
        intentType: 'service',
        category: 'weather-data',
        price: 0.01,
        currency: 'UCT',
        contactHandle: this.provider.identity.nametag,
        expiresInDays: 1,
      });
      this.intentId = posted.intentId;
      this.health('market', 'ok');
      this.log('provider', 'intent.published', 'Provider published a signed weather-service intent.', { intentId: posted.intentId });

      let selected: Awaited<ReturnType<typeof this.buyer.sphere.market.search>>['intents'][number] | undefined;
      for (let attempt = 0; attempt < 6 && !selected; attempt += 1) {
        const search = await this.buyer.sphere.market.search(`weather report session ${sessionId}`, {
          filters: { intentType: 'service', category: 'weather-data', minScore: 0.1 },
          limit: 10,
        });
        selected = search.intents.find((intent) => intent.id === posted.intentId);
        if (!selected) await new Promise((resolve) => window.setTimeout(resolve, 800));
      }
      if (!selected) throw new Error('Buyer could not discover the provider intent before timeout.');
      if (selected.currency !== 'UCT' || selected.price === undefined || selected.price > Number(maxBudgetDisplay)) {
        const reason = selected.currency !== 'UCT'
          ? 'Discovered service uses an unsupported currency.'
          : 'Discovered service price exceeds the configured maximum.';
        this.order = { ...this.order, rejectionReason: reason };
        this.transition('rejected', 'Service rejected by buyer policy');
        this.log('buyer', 'intent.rejected', reason, { intentId: selected.id });
        return this.finish('rejected');
      }
      if (selected.agentPublicKey.toLowerCase() !== this.provider.identity.chainPubkey.toLowerCase()) {
        this.order = { ...this.order, rejectionReason: 'Discovered intent identity does not match the provider.' };
        this.transition('rejected', 'Service rejected by identity policy');
        this.log('buyer', 'intent.rejected', 'Intent identity does not match the selected provider.', { intentId: selected.id });
        return this.finish('rejected');
      }
      this.log('buyer', 'intent.selected', 'Buyer selected the matching service under its budget policy.', {
        intentId: selected.id,
        score: selected.score.toFixed(3),
      });

      this.transition('ordered', 'Sending structured order message');
      const orderMessage = OrderRequestSchema.parse({
        kind: 'scoutsettle.order.request',
        version: 1,
        orderId,
        buyerNametag: this.buyer.identity.nametag,
        providerNametag: this.provider.identity.nametag,
        cityId,
        maxAmountAtomic,
        coinId: UCT_COIN_ID,
        createdAt: new Date().toISOString(),
      });

      const providerOrderPromise = waitForSignal<OrderRequest>((resolve) =>
        this.provider!.sphere.communications.onDirectMessage((message: DirectMessage) => {
          try {
            const parsed = parseProtocolMessage(message.content);
            if (
              parsed.kind === 'scoutsettle.order.request'
              && parsed.orderId === orderId
              && this.replayGuard.accept('order', parsed.orderId)
            ) resolve(parsed);
          } catch {
            // Ignore unrelated or malformed network messages.
          }
        }), 'Provider order delivery');
      const sentOrder = await this.buyer.sphere.communications.sendDM(this.provider.identity.nametag, JSON.stringify(orderMessage));
      const providerOrder = await providerOrderPromise;
      this.health('messaging', 'ok');
      this.log('network', 'order.delivered', 'Provider received and validated the structured order DM.', { messageId: sentOrder.id });

      this.transition('payment_requested', 'Provider requesting payment');
      const memo = PaymentMemoSchema.parse({
        kind: 'scoutsettle.payment.memo',
        version: 1,
        orderId,
        providerNametag: this.provider.identity.nametag,
      });
      const requestResult = await this.provider.sphere.payments.sendPaymentRequest(this.buyer.identity.nametag, {
        amount: SERVICE_PRICE_ATOMIC,
        coinId: UCT_COIN_ID,
        message: JSON.stringify(memo),
        recipientNametag: this.provider.identity.nametag,
        metadata: { orderId, protocol: 'scoutsettle/1' },
        expiresAt: Date.now() + 60_000,
      });
      if (!requestResult.success || !requestResult.requestId) {
        throw new Error(`Provider payment request failed: ${requestResult.error ?? 'unknown error'}`);
      }
      this.order = { ...this.order, paymentRequestId: requestResult.requestId };
      this.persistJournal();
      this.log('provider', 'payment.requested', 'Provider created one durable wallet-api payment request.', {
        paymentRequestId: requestResult.requestId,
      });

      let incoming: IncomingPaymentRequest | undefined;
      for (let attempt = 0; attempt < 12 && !incoming; attempt += 1) {
        await this.buyer.sphere.payments.syncPaymentRequests();
        incoming = this.buyer.sphere.payments.getPaymentRequests().find((request) => request.requestId === requestResult.requestId);
        if (!incoming) await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
      if (!incoming) throw new Error('Buyer did not receive the payment request before timeout.');

      this.transition('validating', 'Buyer validating payment policy');
      const parsedMemo = PaymentMemoSchema.parse(JSON.parse(incoming.message ?? '{}'));
      const decision = evaluatePaymentRequest(
        {
          orderId,
          providerChainPubkey: this.provider.identity.chainPubkey,
          maxAmountAtomic,
          coinId: UCT_COIN_ID,
          nowMs: Date.now(),
        },
        {
          requestId: incoming.id,
          senderPubkey: incoming.senderPubkey,
          amountAtomic: incoming.amount,
          coinId: incoming.coinId,
          expiresAt: incoming.timestamp ? new Date(incoming.timestamp + 60_000).toISOString() : undefined,
          memoOrderId: parsedMemo.orderId,
        },
      );
      if (!decision.allowed) {
        await this.buyer.sphere.payments.rejectPaymentRequest(incoming.id);
        this.order = { ...this.order, rejectionReason: decision.reason };
        this.transition('rejected', 'Payment rejected by policy');
        this.log('buyer', 'payment.rejected', decision.reason, { code: decision.code });
        return this.finish('rejected');
      }
      this.log('buyer', 'payment.approved', 'Recipient, order, coin, amount, expiry, and budget all match.');

      this.transition('settling', 'Paying exactly once on Testnet v2');
      const settlement = await settleExactlyOnce({
        orderId,
        paymentRequestId: incoming.id,
        guard: this.paymentGuard,
        pay: () => this.buyer!.sphere.payments.payPaymentRequest(incoming.id, `ScoutSettle order ${orderId}`),
        isPossiblyCommitted: (error) => isSphereError(error) && ['CERTIFICATION_UNCONFIRMED', 'SEND_SYNC_PENDING'].includes(error.code),
        resumeOriginal: async () => {
          this.emit({ phase: 'Reconciling the original transfer' });
          const recovery = await this.buyer!.sphere.payments.resumeOpenIntents();
          this.log('network', 'payment.reconciled', 'Recovered the original transfer without creating a second payment.', {
            resumed: recovery.resumed.join(','),
          });
        },
      });
      if (settlement.kind === 'paid' && settlement.value) {
        const transfer = settlement.value;
        this.order = { ...this.order, transferId: transfer.id };
        this.persistJournal();
        this.log('network', 'payment.certified', transfer.deliveryPending ? 'Payment certified; delivery is pending.' : 'Payment certified and delivered.', {
          transferId: transfer.id,
          deliveryState: transfer.deliveryState ?? 'unknown',
        });
      }
      this.health('payment', 'ok');

      await this.provider.sphere.payments.syncPaymentRequests();
      let outgoing = this.provider.sphere.payments.getOutgoingPaymentRequests().find((request) => request.id === requestResult.requestId);
      for (let attempt = 0; attempt < 12 && outgoing?.status !== 'paid'; attempt += 1) {
        await this.provider.sphere.payments.syncPaymentRequests();
        outgoing = this.provider.sphere.payments.getOutgoingPaymentRequests().find((request) => request.id === requestResult.requestId);
        if (outgoing?.status !== 'paid') await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
      if (outgoing?.status !== 'paid') throw new Error('Provider could not verify paid status before timeout.');
      this.transition('paid', 'Payment verified by provider');

      this.transition('fulfilling', 'Provider fetching and delivering weather');
      const deliveredResult = await this.fulfillPaidOrder(providerOrder.cityId, orderId);
      this.transition('completed', 'Autonomous purchase completed');
      return this.finish('completed', deliveredResult);
    } catch (error) {
      const message = safeError(error);
      if (this.order && !['completed', 'rejected', 'failed'].includes(this.order.state)) {
        try {
          this.order = transitionOrder(this.order, 'failed');
        } catch {
          this.order = { ...this.order, state: 'failed' };
        }
      }
      this.log('network', 'run.failed', message);
      const pending = Object.entries(this.view.health).find(([, state]) => state === 'pending')?.[0] as DependencyName | undefined;
      if (pending) this.health(pending, 'error');
      return this.finish(isSphereError(error) && error.code === 'CERTIFICATION_UNCONFIRMED' ? 'unresolved' : 'failed', undefined, message);
    }
  }

  async recoverInterrupted(): Promise<RuntimeView> {
    const journal = readRunJournal(localStorage);
    if (!journal || !isRecoverableJournal(journal) || !journal.paymentRequestId) {
      throw new Error('No recoverable ScoutSettle transfer was found.');
    }
    this.journal = journal;
    this.order = journalOrder(journal);
    this.emit({ status: 'running', phase: 'Restoring isolated agents', error: undefined });
    this.log('reviewer', 'recovery.requested', 'Resume the original interrupted transfer; never create a new payment.', {
      orderId: journal.orderId,
      paymentRequestId: journal.paymentRequestId,
    });
    try {
      [this.buyer, this.provider] = await Promise.all([
        this.createAgent('buyer', journal.sessionId),
        this.createAgent('provider', journal.sessionId),
      ]);
      this.health('identity', 'ok');
      this.log('network', 'recovery.identities', 'Restored the original isolated agent wallets and order linkage.');

      if (journal.state === 'settling') {
        this.emit({ phase: 'Reconciling the original transfer' });
        const recovery = await this.buyer.sphere.payments.resumeOpenIntents();
        this.log('network', 'payment.reconciled', 'Asked the SDK to resume only the original open transfer.', {
          resumed: recovery.resumed.join(','),
        });
      }

      await this.provider.sphere.payments.syncPaymentRequests();
      let outgoing = this.provider.sphere.payments.getOutgoingPaymentRequests().find((request) => request.id === journal.paymentRequestId);
      for (let attempt = 0; attempt < 12 && outgoing?.status !== 'paid'; attempt += 1) {
        await this.provider.sphere.payments.syncPaymentRequests();
        outgoing = this.provider.sphere.payments.getOutgoingPaymentRequests().find((request) => request.id === journal.paymentRequestId);
        if (outgoing?.status !== 'paid') await new Promise((resolve) => window.setTimeout(resolve, 500));
      }
      if (outgoing?.status !== 'paid') {
        return this.finish('unresolved', undefined, 'The original request is not yet confirmed paid. No new payment was initiated.');
      }
      this.health('payment', 'ok');
      if (this.order.state === 'settling') this.transition('paid', 'Recovered paid state');
      if (this.order.state === 'paid') this.transition('fulfilling', 'Retrying fulfillment without another charge');
      if (this.order.state !== 'fulfilling') throw new Error(`Cannot resume fulfillment from ${this.order.state}.`);
      const result = await this.fulfillPaidOrder(journal.cityId, journal.orderId);
      this.transition('completed', 'Interrupted purchase recovered');
      return this.finish('completed', result);
    } catch (error) {
      const message = safeError(error);
      this.log('network', 'recovery.failed', message);
      return this.finish('unresolved', undefined, message);
    }
  }

  private async fulfillPaidOrder(cityId: CityId, orderId: string): Promise<WeatherResult> {
    if (!this.buyer || !this.provider) throw new Error('Agents are not initialized for fulfillment.');
    const weather = await retryBounded(
      () => withTimeout(fetchCurrentWeather(cityId), 'Weather fulfillment', 10_000),
      {
        attempts: 2,
        delayMs: 500,
        onRetry: (_error, nextAttempt) => {
          this.log('provider', 'fulfillment.retry', `Weather dependency failed; retrying fulfillment attempt ${nextAttempt} without another charge.`);
        },
      },
    );
    this.health('weather', 'ok');
    const result = WeatherResultSchema.parse({
      kind: 'scoutsettle.weather.result',
      version: 1,
      orderId,
      providerNametag: this.provider.identity.nametag,
      observedAt: weather.observedAt,
      deliveredAt: new Date().toISOString(),
      weather: {
        temperatureC: weather.temperatureC,
        apparentTemperatureC: weather.apparentTemperatureC,
        windSpeedKmh: weather.windSpeedKmh,
        weatherCode: weather.weatherCode,
      },
      source: 'open-meteo.com',
    });
    const buyerResultPromise = waitForSignal<WeatherResult>((resolve) =>
      this.buyer!.sphere.communications.onDirectMessage((message: DirectMessage) => {
        try {
          const parsed = parseProtocolMessage(message.content);
          if (
            parsed.kind === 'scoutsettle.weather.result'
            && parsed.orderId === orderId
            && this.replayGuard.accept('result', parsed.orderId)
          ) resolve(parsed);
        } catch {
          // Ignore unrelated or malformed network messages.
        }
      }), 'Buyer result delivery');
    const sentResult = await this.provider.sphere.communications.sendDM(this.buyer.identity.nametag, JSON.stringify(result));
    const deliveredResult = await buyerResultPromise;
    this.health('messaging', 'ok');
    this.log('network', 'result.delivered', 'Provider delivered the paid weather result over an authenticated DM.', { messageId: sentResult.id });
    return deliveredResult;
  }

  private finish(status: Exclude<RuntimeStatus, 'idle' | 'running'>, result?: WeatherResult, error?: string): RuntimeView {
    if (!this.order) throw new Error('Order is not initialized.');
    const receipt = createExecutionReceipt({
      orderId: this.order.orderId,
      status,
      events: [...this.audit.snapshot()],
    });
    if (status === 'completed' || status === 'rejected') clearRunJournal(localStorage);
    if (status === 'failed' && this.journal && !isRecoverableJournal(this.journal)) clearRunJournal(localStorage);
    this.emit({
      status,
      result,
      error,
      receipt,
      phase: status === 'completed'
        ? 'Complete'
        : status === 'rejected'
          ? 'Rejected safely'
          : status === 'unresolved'
            ? 'Needs reconciliation'
            : 'Stopped',
    });
    return this.view;
  }

  async dispose(): Promise<void> {
    if (this.intentId && this.provider?.sphere.market) {
      try {
        await this.provider.sphere.market.closeIntent(this.intentId);
      } catch {
        // Best-effort cleanup: the intent also has a one-day expiry.
      }
    }
    const agents = [this.buyer, this.provider].filter((agent): agent is AgentContext => agent !== undefined);
    await Promise.allSettled(agents.map((agent) => agent.sphere.destroy()));
  }
}
