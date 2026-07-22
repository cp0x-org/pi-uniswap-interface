import { UNI_LIST, ZKSYNC_LIST } from 'constants/lists'

import { normalizeTokenList } from './fetchTokenList'
import validateTokenList from './validateTokenList'

describe('normalizeTokenList', () => {
  it('leaves standard token lists unchanged', () => {
    const list = { name: 'Example' }
    expect(normalizeTokenList('https://example.com/list.json', list)).toBe(list)
  })

  it('normalizes configured Trust Wallet lists before validation', async () => {
    const list = normalizeTokenList(ZKSYNC_LIST, {
      name: 'Trust Wallet: zkSync List',
      timestamp: '2024-03-18T14:33:26.183301',
      version: { major: 1, minor: 0, patch: 0 },
      tokens: [
        {
          asset: 'native',
          type: 'ZKSYNC',
          address: '0x0000000000000000000000000000000000000000',
          name: 'Wrapped Ether',
          symbol: 'WETH',
          decimals: 18,
          pairs: [],
        },
        {
          asset: 'usdc',
          type: 'ZKSYNC',
          address: '0x3355df6D4c9C3035724Fd0e3914dE96A5a83aaf4',
          name: 'USD Coin Bridged',
          symbol: 'USDC',
          decimals: 6,
          logoURI: 'https://example.com/usdc.png',
          pairs: [],
        },
      ],
    })

    expect(list.name).toBe('Trust Wallet zkSync')
    expect(list.timestamp).toBe('2024-03-18T14:33:26.183Z')
    expect(list.tokens).toEqual([
      {
        chainId: 324,
        address: '0x3355df6D4c9C3035724Fd0e3914dE96A5a83aaf4',
        name: 'USD Coin Bridged',
        symbol: 'USDC',
        decimals: 6,
        logoURI: 'https://example.com/usdc.png',
      },
    ])
    await expect(validateTokenList(list)).resolves.toBe(list)
  })

  it('filters unsupported and newer token formats from configured standard lists', async () => {
    const list = normalizeTokenList(UNI_LIST, {
      name: 'Uniswap Labs Default',
      timestamp: '2026-07-22T00:00:00Z',
      version: { major: 16, minor: 5, patch: 0 },
      tokens: [
        {
          chainId: 1,
          address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
          name: 'USD Coin',
          symbol: 'USDC',
          decimals: 6,
          logoURI: 'https://example.com/usdc.png',
        },
        {
          chainId: 101,
          address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
          name: 'USD Coin',
          symbol: 'USDC',
          decimals: 6,
        },
        {
          chainId: 10,
          address: '0x4200000000000000000000000000000000000042',
          name: 'A token name that is longer than the legacy limit',
          symbol: 'TEST',
          decimals: 18,
        },
      ],
    })

    expect(list.name).toBe('Uniswap Tokens')
    expect(list.tokens).toHaveLength(1)
    expect(list.tokens[0].symbol).toBe('USDC')
    await expect(validateTokenList(list)).resolves.toBe(list)
  })
})
