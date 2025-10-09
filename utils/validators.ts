import { ethers } from 'ethers'
import WAValidator from 'multicoin-address-validator'
import { PublicKey } from '@solana/web3.js'

// Strongly typed supported chains
export type Chain =
  | 'ETH'
  | 'BSC'
  | 'POLYGON'
  | 'BTC'
  | 'LTC'
  | 'DOGE'
  | 'TRON'
  | 'SOL'
  | 'ATOM'
  | string // fallback

type AddressValidator = (address: string) => boolean

// Regex constants
const TRON_REGEX = /^T[a-zA-Z0-9]{33}$/
const ATOM_REGEX = /^cosmos1[0-9a-z]{38}$/

export const chainValidators: Record<string, AddressValidator> = {
  ETH: (address) => ethers.utils.isAddress(address),
  BSC: (address) => ethers.utils.isAddress(address),
  POLYGON: (address) => ethers.utils.isAddress(address),

  BTC: (address) => WAValidator.validate(address, 'btc'),
  LTC: (address) => WAValidator.validate(address, 'ltc'),
  DOGE: (address) => WAValidator.validate(address, 'doge'),

  TRON: (address) => TRON_REGEX.test(address),

  SOL: (address) => {
    try {
      new PublicKey(address)
      return true
    } catch {
      return false
    }
  },

  ATOM: (address) => ATOM_REGEX.test(address),

  DEFAULT: (address) => address.length > 10,
}

/**
 * Validate an address for a given chain
 * @param address The address string to validate
 * @param chain The blockchain name (case-insensitive)
 * @returns true if valid, false otherwise
 */
export function validateAddress(address: string, chain: Chain): boolean {
  try {
    const validator =
      chainValidators[chain.toUpperCase()] || chainValidators.DEFAULT
    return validator(address)
  } catch (err) {
    console.error(
      `[validateAddress] Validation failed for chain=${chain}, address=${address}`,
      err
    )
    return false
  }
}
