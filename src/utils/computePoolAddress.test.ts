import { Token } from '@uniswap/sdk-core'
import { computePoolAddress as computeStandardPoolAddress, FeeAmount } from '@uniswap/v3-sdk'

import { computePoolAddress } from './computePoolAddress'

describe('computePoolAddress', () => {
  it('uses the standard CREATE2 calculation on EVM chains', () => {
    const tokenA = new Token(1, '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', 18)
    const tokenB = new Token(1, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', 6)
    const factoryAddress = '0x1F98431c8aD98523631AE4a59f267346ea31F984'

    expect(computePoolAddress({ chainId: 1, factoryAddress, tokenA, tokenB, fee: FeeAmount.LOW })).toBe(
      computeStandardPoolAddress({ factoryAddress, tokenA, tokenB, fee: FeeAmount.LOW })
    )
  })

  it('uses zkSync CREATE2 calculation for zkSync Era pools', () => {
    const weth = new Token(324, '0x5AEa5775959fBC2557Cc8789bC1bf90A239D9a91', 18)
    const usdc = new Token(324, '0x3355df6D4c9C3035724Fd0e3914dE96A5a83aaf4', 6)

    expect(
      computePoolAddress({
        chainId: 324,
        factoryAddress: '0x8FdA5a7a8dCA67BBcDd10F02Fa0649A937215422',
        tokenA: weth,
        tokenB: usdc,
        fee: FeeAmount.LOW,
      })
    ).toBe('0x3e3dD517fEC2E70EDdba2a626422a4BA286e8c38')
  })
})
