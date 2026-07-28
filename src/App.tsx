import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  CircleAlert,
  CloudSun,
  Download,
  Fingerprint,
  Gauge,
  Network,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unplug,
  WalletCards,
} from 'lucide-react';
import { parseDecimalAmount } from './domain/amount';
import { isRecoverableJournal, journalOrder, readRunJournal } from './domain/run-journal';
import { downloadExecutionReceipt } from './infrastructure/evidence-download';
import type { DependencyName, RuntimeView, ScoutSettleLiveRuntime } from './infrastructure/live-runtime';
import {
  initialSphereViewerState,
  SphereViewerConnection,
  type SphereViewerState,
} from './infrastructure/sphere-connect';
import { cities, type CityId } from './infrastructure/weather';

const initialHealth: RuntimeView['health'] = {
  identity: 'pending',
  market: 'pending',
  messaging: 'pending',
  payment: 'pending',
  weather: 'pending',
};

const initialView: RuntimeView = {
  status: 'idle',
  phase: 'Ready',
  events: [],
  health: initialHealth,
};

const dependencyLabels: Record<DependencyName, string> = {
  identity: 'Identity',
  market: 'Market',
  messaging: 'Nostr DM',
  payment: 'Testnet payment',
  weather: 'Weather data',
};

function shortId(value?: string): string {
  if (!value) return 'Waiting…';
  if (value.length <= 18) return value;
  return `${value.slice(0, 9)}…${value.slice(-6)}`;
}

function statusLabel(status: RuntimeView['status']): string {
  return {
    idle: 'Ready',
    running: 'Agent run active',
    completed: 'Completed',
    rejected: 'Rejected safely',
    failed: 'Stopped with error',
    unresolved: 'Needs reconciliation',
  }[status];
}

function actorLabel(actor: RuntimeView['events'][number]['actor']): string {
  return { reviewer: 'Human goal', buyer: 'Buyer agent', provider: 'Provider agent', network: 'Unicity', weather: 'Weather API' }[actor];
}

function viewerLabel(viewer: SphereViewerState): string {
  if (viewer.status === 'connecting') return 'Connecting…';
  if (viewer.status === 'locked') return 'Wallet locked';
  if (viewer.status === 'connected') {
    if (viewer.identity?.nametag) return `@${viewer.identity.nametag.replace(/^@/, '')}`;
    return shortId(viewer.identity?.directAddress ?? viewer.identity?.chainPubkey);
  }
  if (viewer.status === 'error') return 'Retry Sphere';
  return 'Connect Sphere';
}

export function App() {
  const [cityId, setCityId] = useState<CityId>('singapore');
  const [budget, setBudget] = useState('0.02');
  const [view, setView] = useState<RuntimeView>(() => {
    const journal = readRunJournal(localStorage);
    if (!journal || !isRecoverableJournal(journal)) return initialView;
    return {
      ...initialView,
      status: 'unresolved',
      phase: 'Interrupted transfer found',
      order: journalOrder(journal),
      error: 'The previous run stopped after payment began. Resume the original transfer; ScoutSettle will not create a new payment.',
    };
  });
  const [inputError, setInputError] = useState<string>();
  const [viewerWallet, setViewerWallet] = useState<SphereViewerState>(initialSphereViewerState);
  const runtimeRef = useRef<ScoutSettleLiveRuntime | undefined>(undefined);
  const viewerWalletRef = useRef<SphereViewerConnection | undefined>(undefined);

  const budgetAtomic = useMemo(() => {
    try {
      return parseDecimalAmount(budget, 18);
    } catch {
      return undefined;
    }
  }, [budget]);

  useEffect(() => {
    if (!viewerWalletRef.current) {
      const connection = new SphereViewerConnection(setViewerWallet);
      viewerWalletRef.current = connection;
      void connection.autoConnect();
    }
    return () => {
      void runtimeRef.current?.dispose();
    };
  }, []);

  async function toggleViewerWallet() {
    const connection = viewerWalletRef.current;
    if (!connection) return;
    if (viewerWallet.status === 'connected') await connection.disconnect();
    else if (viewerWallet.status === 'disconnected' || viewerWallet.status === 'error') await connection.connect();
  }

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInputError(undefined);
    try {
      const atomic = parseDecimalAmount(budget, 18);
      if (BigInt(atomic) <= 0n) throw new Error('Budget must be greater than zero.');
      await runtimeRef.current?.dispose();
      const { ScoutSettleLiveRuntime: Runtime } = await import('./infrastructure/live-runtime');
      const runtime = new Runtime(setView);
      runtimeRef.current = runtime;
      await runtime.run(cityId, budget);
    } catch (error) {
      setInputError(error instanceof Error ? error.message : String(error));
    }
  }

  async function reset() {
    await runtimeRef.current?.dispose();
    runtimeRef.current = undefined;
    setView(initialView);
    setInputError(undefined);
  }

  async function recoverInterrupted() {
    setInputError(undefined);
    try {
      await runtimeRef.current?.dispose();
      const { ScoutSettleLiveRuntime: Runtime } = await import('./infrastructure/live-runtime');
      const runtime = new Runtime(setView);
      runtimeRef.current = runtime;
      await runtime.recoverInterrupted();
    } catch (error) {
      setInputError(error instanceof Error ? error.message : String(error));
    }
  }

  function downloadReceipt() {
    if (!view.receipt) return;
    downloadExecutionReceipt(view.receipt);
  }

  const running = view.status === 'running';
  const terminal = ['completed', 'rejected', 'failed', 'unresolved'].includes(view.status);
  const recoverableJournal = readRunJournal(localStorage);
  const recoveryRequired = recoverableJournal !== undefined && isRecoverableJournal(recoverableJournal);

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="ScoutSettle home">
          <span className="brand-mark"><Sparkles size={18} /></span>
          ScoutSettle
        </a>
        <div className="header-actions">
          <button
            className={`sphere-pill sphere-${viewerWallet.status}`}
            type="button"
            onClick={() => void toggleViewerWallet()}
            disabled={viewerWallet.status === 'connecting' || viewerWallet.status === 'locked'}
            aria-label={viewerWallet.status === 'connected' ? `Disconnect Sphere wallet ${viewerLabel(viewerWallet)}` : viewerLabel(viewerWallet)}
            title={viewerWallet.status === 'connected' ? 'Viewer identity only · click to disconnect' : viewerWallet.error}
          >
            {viewerWallet.status === 'connected' ? <Unplug size={14} /> : <WalletCards size={14} />}
            <span aria-live="polite">{viewerLabel(viewerWallet)}</span>
          </button>
          <div className="network-pill"><span /> Unicity Testnet v2</div>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow"><Bot size={15} /> Autonomous machine commerce, made visible</div>
        <h1>Set the goal.<br /><em>Agents settle the rest.</em></h1>
        <p className="hero-copy">
          Watch an autonomous buyer discover a weather service, enforce your budget, pay exactly once,
          and receive the result through real Unicity market, messaging, and payment rails.
        </p>
        <div className="hero-proof">
          <span><ShieldCheck size={17} /> Policy-bound</span>
          <span><Fingerprint size={17} /> Separate identities</span>
          <span><WalletCards size={17} /> Test tokens only</span>
          <span><ShieldCheck size={17} /> Viewer wallet: identity only</span>
        </div>
        {viewerWallet.error && <p className="wallet-error" role="alert">{viewerWallet.error}</p>}
      </section>

      <section className="workspace" aria-labelledby="workspace-title">
        <div className="workspace-heading">
          <div>
            <span className="section-number">01</span>
            <h2 id="workspace-title">Give the buyer one goal</h2>
          </div>
          <span className={`status-badge status-${view.status}`} aria-live="polite">{statusLabel(view.status)}</span>
        </div>

        <form className="goal-card" onSubmit={(event) => void run(event)}>
          <label>
            Service destination
            <select value={cityId} onChange={(event) => setCityId(event.target.value as CityId)} disabled={running || recoveryRequired}>
              {Object.entries(cities).map(([id, city]) => <option key={id} value={id}>{city.label}</option>)}
            </select>
          </label>
          <label>
            Maximum budget
            <div className="amount-input">
              <input
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                inputMode="decimal"
                aria-describedby="budget-help"
                disabled={running || recoveryRequired}
              />
              <span>UCT</span>
            </div>
            <small id="budget-help">Provider price: 0.01 test UCT · no real funds</small>
          </label>
          <button className="run-button" type="submit" disabled={running || recoveryRequired || budgetAtomic === undefined}>
            {running ? <><RefreshCw className="spin" size={18} /> Agents working</> : <>Run autonomous purchase <ArrowRight size={18} /></>}
          </button>
        </form>
        {(inputError || view.error) && <div className="error-banner" role="alert"><CircleAlert size={18} /> {inputError ?? view.error}</div>}
      </section>

      <section className="agent-grid" aria-label="Agent identities">
        <article className="agent-card buyer-card">
          <div className="agent-icon"><Bot size={24} /></div>
          <div><span>Buyer agent</span><h3>{view.buyer?.nametag ?? 'Not initialized'}</h3></div>
          <dl>
            <div><dt>Policy</dt><dd>≤ {budget || '—'} UCT</dd></div>
            <div><dt>Identity</dt><dd title={view.buyer?.chainPubkey}>{shortId(view.buyer?.chainPubkey)}</dd></div>
          </dl>
        </article>
        <div className="agent-connector"><span /><Network size={19} /><span /></div>
        <article className="agent-card provider-card">
          <div className="agent-icon"><CloudSun size={24} /></div>
          <div><span>Provider agent</span><h3>{view.provider?.nametag ?? 'Not initialized'}</h3></div>
          <dl>
            <div><dt>Service</dt><dd>Live weather</dd></div>
            <div><dt>Identity</dt><dd title={view.provider?.chainPubkey}>{shortId(view.provider?.chainPubkey)}</dd></div>
          </dl>
        </article>
      </section>

      <section className="trace-section" aria-labelledby="trace-title">
        <div className="workspace-heading">
          <div><span className="section-number">02</span><h2 id="trace-title">Every decision, in the open</h2></div>
          <span className="phase-label"><Gauge size={15} /> {view.phase}</span>
        </div>
        {view.events.length === 0 ? (
          <div className="empty-trace"><Network size={28} /><p>The signed execution trail will appear here.</p></div>
        ) : (
          <ol className="timeline" aria-live="polite">
            {view.events.map((event) => (
              <li key={event.sequence}>
                <span className="event-number">{String(event.sequence).padStart(2, '0')}</span>
                <div>
                  <div className="event-meta"><strong>{actorLabel(event.actor)}</strong><time>{new Date(event.timestamp).toLocaleTimeString()}</time></div>
                  <p>{event.summary}</p>
                  {event.publicIds && <code>{Object.entries(event.publicIds).map(([key, value]) => `${key}: ${shortId(value)}`).join(' · ')}</code>}
                </div>
                <Check className="event-check" size={16} />
              </li>
            ))}
          </ol>
        )}
        <div className="health-strip" aria-label="Dependency health">
          {(Object.entries(view.health ?? initialHealth) as [DependencyName, RuntimeView['health'][DependencyName]][]).map(([name, state]) => (
            <span key={name} className={`health-${state}`}><i />{dependencyLabels[name]}</span>
          ))}
        </div>
      </section>

      {view.result && (
        <section className="result-card" aria-labelledby="result-title">
          <div><span className="section-number">03</span><h2 id="result-title">Paid result delivered</h2></div>
          <div className="weather-reading">
            <strong>{view.result.weather.temperatureC.toFixed(1)}°</strong>
            <span>Feels like {view.result.weather.apparentTemperatureC.toFixed(1)}°C</span>
            <span>Wind {view.result.weather.windSpeedKmh.toFixed(1)} km/h</span>
          </div>
          <p>Observed {new Date(view.result.observedAt).toLocaleString()} · Source: Open-Meteo</p>
        </section>
      )}

      {terminal && (
        <div className="completion-actions">
          {recoveryRequired && (
            <button type="button" onClick={() => void recoverInterrupted()}><RefreshCw size={17} /> Resume original transfer</button>
          )}
          <button type="button" onClick={downloadReceipt} disabled={!view.receipt}><Download size={17} /> Download evidence</button>
          {!recoveryRequired && <button className="secondary-button" type="button" onClick={() => void reset()}><RefreshCw size={17} /> New run</button>}
        </div>
      )}

      <section className="explain-grid">
        <article><span>1</span><h3>Discover</h3><p>The provider posts a signed market intent. The buyer searches semantically and filters by policy.</p></article>
        <article><span>2</span><h3>Verify</h3><p>The buyer matches order, recipient, asset, price, expiry, and budget before authorizing value.</p></article>
        <article><span>3</span><h3>Settle</h3><p>A wallet-api payment request creates one durable transfer. Uncertain outcomes resume, never resend.</p></article>
        <article><span>4</span><h3>Deliver</h3><p>Only a paid order unlocks fulfillment. The provider returns the result through an authenticated DM.</p></article>
      </section>

      <footer>
        <span>ScoutSettle · Original Testnet v2 demonstration</span>
        <span>No mainnet · No real funds · No guaranteed XP value</span>
      </footer>
    </main>
  );
}
