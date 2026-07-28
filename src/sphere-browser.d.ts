declare module '@unicitylabs/sphere-sdk/impl/browser' {
  import type {
    GroupChatModuleConfig,
    MarketModuleConfig,
    OracleProvider,
    PriceProvider,
    StorageProvider,
    TokenStorageProvider,
    TransportProvider,
    TxfStorageDataBase,
  } from '@unicitylabs/sphere-sdk';

  export interface BrowserProvidersConfig {
    network: 'testnet' | 'testnet2' | 'mainnet' | 'dev';
    debug?: boolean;
    storage?: { prefix?: string; dbName?: string; debug?: boolean };
    transport?: Record<string, unknown>;
    oracle?: { url?: string; apiKey?: string; timeout?: number; debug?: boolean };
    price?: Record<string, unknown>;
    groupChat?: boolean | Record<string, unknown>;
    market?: boolean | { enabled?: boolean; apiUrl?: string; timeout?: number };
  }

  export interface BrowserProviders {
    storage: StorageProvider;
    transport: TransportProvider;
    oracle: OracleProvider;
    tokenStorage: TokenStorageProvider<TxfStorageDataBase>;
    price?: PriceProvider;
    groupChat?: GroupChatModuleConfig | boolean;
    market?: MarketModuleConfig | boolean;
  }

  export function createBrowserProviders(config: BrowserProvidersConfig): BrowserProviders;
}
