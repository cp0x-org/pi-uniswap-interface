import { JsonRpcProvider } from '@ethersproject/providers'

import { SupportedChainId } from './chains'

const INFURA_KEY = process.env.REACT_APP_INFURA_KEY
if (typeof INFURA_KEY === 'undefined') {
  throw new Error(`REACT_APP_INFURA_KEY must be a defined environment variable`)
}

const ANKR_KEY = process.env.REACT_APP_ANKR_KEY ?? '9c362f1cc688d02744c2dbd80c437a60328302985f9b5526ead3ebd109e8262b'
const ankrRpcUrl = (network: string) => `https://rpc.ankr.com/${network}/${ANKR_KEY}`

// The configured Ankr project rejects localhost origins. Keep those endpoints in production, while using
// CORS-enabled public endpoints during local development. This can be overridden for an Ankr project that allows
// development origins.
const USE_PUBLIC_DEVELOPMENT_RPCS =
  process.env.NODE_ENV === 'development' && process.env.REACT_APP_USE_ANKR_IN_DEVELOPMENT !== 'true'
const rpcUrl = (primaryUrl: string, developmentUrl: string) =>
  USE_PUBLIC_DEVELOPMENT_RPCS ? developmentUrl : primaryUrl

export const ROBINHOOD_RPC_URL =
  process.env.REACT_APP_ROBINHOOD_RPC_URL ??
  'https://robinhood-mainnet.g.alchemy.com/v2/WG8KY1wXSn6Xgu8vp1a-0QFMK4E-rfez'
export const ROBINHOOD_FALLBACK_RPC_URL = 'https://rpc.mainnet.chain.robinhood.com'

// CORS-enabled public endpoints for the Ankr-backed chains. Used both as the local-dev primary (the
// Ankr project rejects localhost origins) and — crucially — as production fallbacks: if the Ankr key
// is origin-restricted and gets blocked on the deployed domain, the network connector can still
// resolve a chainId here instead of leaving it undefined.
const PUBLIC_RPC_URLS: { [chainId: number]: string } = {
  [SupportedChainId.MAINNET]: 'https://ethereum-rpc.publicnode.com',
  [SupportedChainId.OPTIMISM]: 'https://mainnet.optimism.io',
  [SupportedChainId.ARBITRUM_ONE]: 'https://arb1.arbitrum.io/rpc',
  [SupportedChainId.POLYGON]: 'https://polygon-bor-rpc.publicnode.com',
  [SupportedChainId.CELO]: 'https://forno.celo.org',
  [SupportedChainId.BNB]: 'https://bsc-dataseed.binance.org',
  [SupportedChainId.AVALANCHE]: 'https://api.avax.network/ext/bc/C/rpc',
  [SupportedChainId.BASE]: 'https://mainnet.base.org',
  [SupportedChainId.ZKSYNC]: 'https://mainnet.era.zksync.io',
}

/**
 * These are the network URLs used by the interface when there is not another available source of chain data
 */
export const RPC_URLS: { [key in SupportedChainId]: string } = {
  [SupportedChainId.MAINNET]: rpcUrl(ankrRpcUrl('eth'), PUBLIC_RPC_URLS[SupportedChainId.MAINNET]),
  [SupportedChainId.RINKEBY]: `https://rinkeby.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.ROPSTEN]: `https://ropsten.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.GOERLI]: `https://goerli.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.KOVAN]: `https://kovan.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.OPTIMISM]: rpcUrl(ankrRpcUrl('optimism'), PUBLIC_RPC_URLS[SupportedChainId.OPTIMISM]),
  [SupportedChainId.OPTIMISTIC_KOVAN]: `https://optimism-kovan.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.ARBITRUM_ONE]: rpcUrl(ankrRpcUrl('arbitrum'), PUBLIC_RPC_URLS[SupportedChainId.ARBITRUM_ONE]),
  [SupportedChainId.ARBITRUM_RINKEBY]: `https://arbitrum-rinkeby.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.POLYGON]: rpcUrl(ankrRpcUrl('polygon'), PUBLIC_RPC_URLS[SupportedChainId.POLYGON]),
  [SupportedChainId.POLYGON_MUMBAI]: `https://polygon-mumbai.infura.io/v3/${INFURA_KEY}`,
  [SupportedChainId.CELO]: rpcUrl(ankrRpcUrl('celo'), PUBLIC_RPC_URLS[SupportedChainId.CELO]),
  [SupportedChainId.CELO_ALFAJORES]: `https://alfajores-forno.celo-testnet.org`,
  [SupportedChainId.BNB]: rpcUrl(ankrRpcUrl('bsc'), PUBLIC_RPC_URLS[SupportedChainId.BNB]),
  [SupportedChainId.AVALANCHE]: rpcUrl(ankrRpcUrl('avalanche'), PUBLIC_RPC_URLS[SupportedChainId.AVALANCHE]),
  [SupportedChainId.BASE]: rpcUrl(ankrRpcUrl('base'), PUBLIC_RPC_URLS[SupportedChainId.BASE]),
  [SupportedChainId.ZKSYNC]: rpcUrl(ankrRpcUrl('zksync_era'), PUBLIC_RPC_URLS[SupportedChainId.ZKSYNC]),
  [SupportedChainId.ROBINHOOD]: rpcUrl(ROBINHOOD_RPC_URL, ROBINHOOD_FALLBACK_RPC_URL),
}

/**
 * The network connector probes multiple endpoints per chain and selects the first responsive one
 * (see getBestProvider in @web3-react/network). Every Ankr-backed chain lists a public fallback so a
 * blocked/origin-restricted Ankr key can't leave chainId undefined — which would make Web3Status (the
 * "Connect Wallet" button) and NetworkSelector render null. MAINNET is the connector's defaultChainId
 * (activated eagerly on load), so it additionally falls back to Infura.
 */
const ankrChainWithFallback = (chainId: SupportedChainId, ...extra: string[]): string[] =>
  Array.from(new Set([RPC_URLS[chainId], PUBLIC_RPC_URLS[chainId], ...extra]))

export const NETWORK_RPC_URLS: { [key in SupportedChainId]: string | string[] } = {
  ...RPC_URLS,
  [SupportedChainId.MAINNET]: ankrChainWithFallback(
    SupportedChainId.MAINNET,
    `https://mainnet.infura.io/v3/${INFURA_KEY}`
  ),
  [SupportedChainId.OPTIMISM]: ankrChainWithFallback(SupportedChainId.OPTIMISM),
  [SupportedChainId.ARBITRUM_ONE]: ankrChainWithFallback(SupportedChainId.ARBITRUM_ONE),
  [SupportedChainId.POLYGON]: ankrChainWithFallback(SupportedChainId.POLYGON),
  [SupportedChainId.CELO]: ankrChainWithFallback(SupportedChainId.CELO),
  [SupportedChainId.BNB]: ankrChainWithFallback(SupportedChainId.BNB),
  [SupportedChainId.AVALANCHE]: ankrChainWithFallback(SupportedChainId.AVALANCHE),
  [SupportedChainId.BASE]: ankrChainWithFallback(SupportedChainId.BASE),
  [SupportedChainId.ZKSYNC]: ankrChainWithFallback(SupportedChainId.ZKSYNC),
  [SupportedChainId.ROBINHOOD]: USE_PUBLIC_DEVELOPMENT_RPCS
    ? ROBINHOOD_FALLBACK_RPC_URL
    : [ROBINHOOD_RPC_URL, ROBINHOOD_FALLBACK_RPC_URL],
}

export const MAINNET_PROVIDER = new JsonRpcProvider(RPC_URLS[SupportedChainId.MAINNET])
