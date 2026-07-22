import type { TokenList } from '@uniswap/token-lists'
import { ALL_SUPPORTED_CHAIN_IDS } from 'constants/chains'
import { TOKEN_LIST_ADAPTERS } from 'constants/lists'
import contenthashToUri from 'lib/utils/contenthashToUri'
import parseENSAddress from 'lib/utils/parseENSAddress'
import uriToHttp from 'lib/utils/uriToHttp'

import validateTokenList from './validateTokenList'

export const DEFAULT_TOKEN_LIST = 'https://gateway.ipfs.io/ipns/tokens.uniswap.org'

const listCache = new Map<string, TokenList>()
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'
const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/
const TOKEN_NAME_PATTERN = /^[ \w.'+\-%/À-ÖØ-öø-ÿ:&[\]()]+$/
const TOKEN_SYMBOL_PATTERN = /^[a-zA-Z0-9+\-%/$.]+$/

type JsonObject = Record<string, any>

function normalizedTimestamp(timestamp: unknown): string {
  if (typeof timestamp !== 'string') return '1970-01-01T00:00:00.000Z'

  const timestampWithTimezone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(timestamp) ? timestamp : `${timestamp}Z`
  // The token-list schema uses the browser's date-time validator, which only accepts millisecond precision.
  const timestampWithMilliseconds = timestampWithTimezone.replace(/\.(\d{3})\d+(?=z|[+-]\d{2}:?\d{2}$)/i, '.$1')
  const date = new Date(timestampWithMilliseconds)
  return Number.isNaN(date.getTime()) ? '1970-01-01T00:00:00.000Z' : date.toISOString()
}

function copyOptionalProperties(source: JsonObject, target: JsonObject, properties: string[]) {
  properties.forEach((property) => {
    if (source[property] !== undefined && source[property] !== null) {
      target[property] = source[property]
    }
  })
}

function isCompatibleToken(token: JsonObject): boolean {
  return (
    Number.isInteger(token.chainId) &&
    (ALL_SUPPORTED_CHAIN_IDS as readonly number[]).includes(token.chainId) &&
    typeof token.address === 'string' &&
    ADDRESS_PATTERN.test(token.address) &&
    token.address.toLowerCase() !== ZERO_ADDRESS &&
    Number.isInteger(token.decimals) &&
    token.decimals >= 0 &&
    token.decimals <= 255 &&
    typeof token.name === 'string' &&
    token.name.length >= 1 &&
    token.name.length <= 40 &&
    TOKEN_NAME_PATTERN.test(token.name) &&
    typeof token.symbol === 'string' &&
    token.symbol.length >= 1 &&
    token.symbol.length <= 20 &&
    TOKEN_SYMBOL_PATTERN.test(token.symbol)
  )
}

/** Adapts configured current lists to the older Uniswap token-list schema used by this interface. */
export function normalizeTokenList(listUrl: string, json: unknown): TokenList {
  const adapter = TOKEN_LIST_ADAPTERS[listUrl]
  if (!adapter || !json || typeof json !== 'object') return json as TokenList

  const rawList = json as JsonObject
  if (!Array.isArray(rawList.tokens)) return json as TokenList

  const normalizedTokens = rawList.tokens
    .map((token: JsonObject) => {
      const normalizedToken: JsonObject = {
        chainId: adapter.chainId ?? token.chainId,
        address: token.address,
        decimals: token.decimals,
        name: token.name,
        symbol: token.symbol,
      }
      copyOptionalProperties(token, normalizedToken, ['logoURI', 'tags', 'extensions'])
      return normalizedToken
    })
    .filter(isCompatibleToken)
    .slice(0, 10_000)

  const normalizedList: JsonObject = {
    name: adapter.name,
    timestamp: normalizedTimestamp(rawList.timestamp),
    version: rawList.version,
    tokens: normalizedTokens,
  }
  copyOptionalProperties(rawList, normalizedList, ['logoURI', 'keywords', 'tags'])
  return normalizedList as TokenList
}

/** Fetches and validates a token list. */
export default async function fetchTokenList(
  listUrl: string,
  resolveENSContentHash: (ensName: string) => Promise<string>
): Promise<TokenList> {
  const cached = listCache?.get(listUrl) // avoid spurious re-fetches
  if (cached) {
    return cached
  }

  let urls: string[]
  const parsedENS = parseENSAddress(listUrl)
  if (parsedENS) {
    let contentHashUri
    try {
      contentHashUri = await resolveENSContentHash(parsedENS.ensName)
    } catch (error) {
      const message = `failed to resolve ENS name: ${parsedENS.ensName}`
      console.debug(message, error)
      throw new Error(message)
    }
    let translatedUri
    try {
      translatedUri = contenthashToUri(contentHashUri)
    } catch (error) {
      const message = `failed to translate contenthash to URI: ${contentHashUri}`
      console.debug(message, error)
      throw new Error(message)
    }
    urls = uriToHttp(`${translatedUri}${parsedENS.ensPath ?? ''}`)
  } else {
    urls = uriToHttp(listUrl)
  }

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i]
    const isLast = i === urls.length - 1
    let response
    try {
      response = await fetch(url, { credentials: 'omit' })
    } catch (error) {
      const message = `failed to fetch list: ${listUrl}`
      console.debug(message, error)
      if (isLast) throw new Error(message)
      continue
    }

    if (!response.ok) {
      const message = `failed to fetch list: ${listUrl}`
      console.debug(message, response.statusText)
      if (isLast) throw new Error(message)
      continue
    }

    const json = await response.json()
    const list = await validateTokenList(normalizeTokenList(listUrl, json))
    listCache?.set(listUrl, list)
    return list
  }

  throw new Error('Unrecognized list URL protocol.')
}
