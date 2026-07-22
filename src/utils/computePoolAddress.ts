import { defaultAbiCoder } from '@ethersproject/abi'
import { getAddress } from '@ethersproject/address'
import { BytesLike, concat, hexZeroPad } from '@ethersproject/bytes'
import { keccak256 } from '@ethersproject/keccak256'
import { keccak256 as solidityKeccak256 } from '@ethersproject/solidity'
import { toUtf8Bytes } from '@ethersproject/strings'
import { Token } from '@uniswap/sdk-core'
import { computePoolAddress as computeStandardPoolAddress, FeeAmount } from '@uniswap/v3-sdk'
import { SupportedChainId } from 'constants/chains'

// zkSync compiles V3 pools to different bytecode and uses its own CREATE2 address derivation.
export const ZKSYNC_POOL_INIT_CODE_HASH = '0x010013f177ea1fcbc4520f9a3ca7cd2d1d77959e05aa66484027cb38e712aeed'

function computeZksyncCreate2Address(
  sender: string,
  bytecodeHash: BytesLike,
  salt: BytesLike,
  input: BytesLike = '0x'
) {
  const prefix = keccak256(toUtf8Bytes('zksyncCreate2'))
  const inputHash = keccak256(input)
  const addressBytes = keccak256(concat([prefix, hexZeroPad(sender, 32), salt, bytecodeHash, inputHash])).slice(26)
  return getAddress(addressBytes)
}

export function computePoolAddress({
  chainId,
  factoryAddress,
  tokenA,
  tokenB,
  fee,
}: {
  chainId: number
  factoryAddress: string
  tokenA: Token
  tokenB: Token
  fee: FeeAmount
}): string {
  if (chainId !== SupportedChainId.ZKSYNC) {
    return computeStandardPoolAddress({ factoryAddress, tokenA, tokenB, fee })
  }

  const [token0, token1] = tokenA.sortsBefore(tokenB) ? [tokenA, tokenB] : [tokenB, tokenA]
  const salt = solidityKeccak256(
    ['bytes'],
    [defaultAbiCoder.encode(['address', 'address', 'uint24'], [token0.address, token1.address, fee])]
  )
  return computeZksyncCreate2Address(factoryAddress, ZKSYNC_POOL_INIT_CODE_HASH, salt)
}
