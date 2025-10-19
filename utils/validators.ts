import { ethers } from 'ethers'
import WAValidator from 'multicoin-address-validator'
import { PublicKey } from '@solana/web3.js'

// --------------------
// 🔒 Strong Typings
// --------------------
export type Chain =
  | 'ETH'
  | 'BSC'
  | 'POLYGON'
  | 'ARBITRUM'
  | 'OPTIMISM'
  | 'AVALANCHE'
  | 'BASE'
  | 'BTC'
  | 'LTC'
  | 'DOGE'
  | 'TRON'
  | 'SOL'
  | 'ATOM'
  | string

type AddressValidator = (address: string) => boolean

// --------------------
// ⚙️ Regex & Constants
// --------------------
const TRON_REGEX = /^T[a-zA-Z0-9]{33}$/
const ATOM_REGEX = /^cosmos1[0-9a-z]{38}$/
const BECH32_REGEX = /^([a-z0-9]{1,83})1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{6,87}$/i

// --------------------
// ⚡ Helper Functions
// --------------------
const isEvmAddress = (address: string): boolean => ethers.utils.isAddress(address)

const isValidBech32 = (address: string): boolean => BECH32_REGEX.test(address)

const isSolanaAddress = (address: string): boolean => {
  try {
    const key = new PublicKey(address)
    return PublicKey.isOnCurve(key.toBytes())
  } catch {
    return false
  }
}

const safeValidate = (fn: AddressValidator): AddressValidator => (address) => {
  try {
    return fn(address)
  } catch {
    return false
  }
}

// --------------------
// 🧠 Chain Validators
// --------------------
export const chainValidators: Record<string, AddressValidator> = {
  // EVM-based
  ETH: safeValidate(isEvmAddress),
  BSC: safeValidate(isEvmAddress),
  POLYGON: safeValidate(isEvmAddress),
  ARBITRUM: safeValidate(isEvmAddress),
  OPTIMISM: safeValidate(isEvmAddress),
  AVALANCHE: safeValidate(isEvmAddress),
  BASE: safeValidate(isEvmAddress),

  // Bitcoin-like chains
  BTC: safeValidate((a) => WAValidator.validate(a, 'btc')),
  LTC: safeValidate((a) => WAValidator.validate(a, 'ltc')),
  DOGE: safeValidate((a) => WAValidator.validate(a, 'doge')),

  // TRON
  TRON: safeValidate((a) => TRON_REGEX.test(a)),

  // Solana
  SOL: safeValidate(isSolanaAddress),

  // Cosmos (ATOM) + Bech32 chains
  ATOM: safeValidate((a) => ATOM_REGEX.test(a) || isValidBech32(a)),

  // Default fallback
  DEFAULT: (address) => address.length > 10 && /^[a-zA-Z0-9]+$/.test(address),
}

// --------------------
// 🧩 Main Function
// --------------------
export function validateAddress(address: string, chain: Chain): boolean {
  if (!address || typeof address !== 'string') return false
  const normalizedChain = chain?.toUpperCase().trim()
  const validator = chainValidators[normalizedChain] || chainValidators.DEFAULT

  const isValid = validator(address)

  // 💬 Optional: Cross-check for EVM chains
  if (!isValid && ['ETH', 'BSC', 'POLYGON', 'ARBITRUM', 'OPTIMISM', 'AVALANCHE', 'BASE'].includes(normalizedChain)) {
    return ethers.utils.isAddress(address)
  }

  return isValid
}

// --------------------
// 🧰 Utility (optional)
// --------------------
export function detectChainByAddress(address: string): string | null {
  if (!address) return null
  if (ethers.utils.isAddress(address)) return 'EVM'
  if (TRON_REGEX.test(address)) return 'TRON'
  if (ATOM_REGEX.test(address) || isValidBech32(address)) return 'COSMOS'
  try {
    new PublicKey(address)
    return 'SOLANA'
  } catch {}
  if (WAValidator.validate(address, 'btc')) return 'BTC'
  if (WAValidator.validate(address, 'ltc')) return 'LTC'
  if (WAValidator.validate(address, 'doge')) return 'DOGE'
  return null
}
