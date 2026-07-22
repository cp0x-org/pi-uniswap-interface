import { SupportedChainId } from './chains'

export const UNI_LIST = 'https://tokens.uniswap.org'
export const UNI_EXTENDED_LIST = 'https://gateway.pinata.cloud/ipfs/QmaQvV3pWKKaWJcHvSBuvQMrpckV3KKtGJ6p3HZjakwFtX'
const AAVE_LIST = 'tokenlist.aave.eth'
const BA_LIST = 'https://raw.githubusercontent.com/The-Blockchain-Association/sec-notice-list/master/ba-sec-list.json'
const CMC_ALL_LIST = 'https://api.coinmarketcap.com/data-api/v3/uniswap/all.json'
export const COINGECKO_LIST = 'https://tokens.coingecko.com/uniswap/all.json'
export const COMPOUND_LIST =
  'https://raw.githubusercontent.com/compound-finance/token-list/master/compound.tokenlist.json'
const GEMINI_LIST = 'https://www.gemini.com/uniswap/manifest.json'
const KLEROS_LIST = 't2crtokens.eth'
const ROLL_LIST = 'https://app.tryroll.com/tokens.json'
export const SET_LIST = 'https://raw.githubusercontent.com/SetProtocol/uniswap-tokenlist/main/set.tokenlist.json'
const WRAPPED_LIST = 'wrapped.tokensoft.eth'

export const OPTIMISM_LIST = 'https://static.optimism.io/optimism.tokenlist.json'
export const ARBITRUM_LIST = 'https://tokenlist.arbitrum.io/ArbTokenLists/arbed_arb_whitelist_era.json'
export const CELO_LIST = 'https://celo-org.github.io/celo-token-list/celo.tokenlist.json'
export const ZKSYNC_LIST =
  'https://raw.githubusercontent.com/trustwallet/assets/refs/heads/master/blockchains/zksync/tokenlist.json'
export const AVALANCHE_LIST =
  'https://raw.githubusercontent.com/trustwallet/assets/refs/heads/master/blockchains/avalanchec/tokenlist.json'
export const BNB_LIST =
  'https://raw.githubusercontent.com/trustwallet/assets/refs/heads/master/blockchains/smartchain/tokenlist.json'
export const BASE_LIST =
  'https://raw.githubusercontent.com/trustwallet/assets/refs/heads/master/blockchains/base/tokenlist.json'

/**
 * Current lists may contain non-EVM tokens or fields that are not accepted by this interface's older token-list
 * schema. These exact URLs are normalized before validation; Trust Wallet lists also receive their chain ID here.
 */
export const TOKEN_LIST_ADAPTERS: Record<string, { chainId?: SupportedChainId; name: string }> = {
  [UNI_LIST]: { name: 'Uniswap Tokens' },
  [COINGECKO_LIST]: { name: 'CoinGecko' },
  [COMPOUND_LIST]: { name: 'Compound' },
  [SET_LIST]: { name: 'Set Protocol' },
  [ARBITRUM_LIST]: { name: 'Arbitrum' },
  [OPTIMISM_LIST]: { name: 'Optimism' },
  [CELO_LIST]: { name: 'Celo' },
  [ZKSYNC_LIST]: { chainId: SupportedChainId.ZKSYNC, name: 'Trust Wallet zkSync' },
  [AVALANCHE_LIST]: { chainId: SupportedChainId.AVALANCHE, name: 'Trust Wallet Avalanche' },
  [BNB_LIST]: { chainId: SupportedChainId.BNB, name: 'Trust Wallet BNB' },
  [BASE_LIST]: { chainId: SupportedChainId.BASE, name: 'Trust Wallet Base' },
}

export const UNSUPPORTED_LIST_URLS: string[] = [BA_LIST]

// this is the default list of lists that are exposed to users
// lower index == higher priority for token import
const DEFAULT_LIST_OF_LISTS_TO_DISPLAY: string[] = [
  UNI_LIST,
  UNI_EXTENDED_LIST,
  COMPOUND_LIST,
  AAVE_LIST,
  CMC_ALL_LIST,
  COINGECKO_LIST,
  KLEROS_LIST,
  GEMINI_LIST,
  WRAPPED_LIST,
  SET_LIST,
  ROLL_LIST,
  ARBITRUM_LIST,
  OPTIMISM_LIST,
  CELO_LIST,
  ZKSYNC_LIST,
  AVALANCHE_LIST,
  BNB_LIST,
  BASE_LIST,
]

export const DEFAULT_LIST_OF_LISTS: string[] = [
  ...DEFAULT_LIST_OF_LISTS_TO_DISPLAY,
  ...UNSUPPORTED_LIST_URLS, // need to load dynamic unsupported tokens as well
]

// default lists to be 'active' aka searched across
export const DEFAULT_ACTIVE_LIST_URLS: string[] = [UNI_LIST, GEMINI_LIST]
