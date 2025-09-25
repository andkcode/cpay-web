import { ethers } from 'ethers'
import WAValidator from 'multicoin-address-validator'

export const chainValidators: Record<string, (address: string) => boolean> = {
  ETH: (address) => ethers.utils.isAddress(address),
  BSC: (address) => ethers.utils.isAddress(address),
  POLYGON: (address) => ethers.utils.isAddress(address),

  BTC: (address) => WAValidator.validate(address, 'btc'),
  LTC: (address) => WAValidator.validate(address, 'ltc'),
  DOGE: (address) => WAValidator.validate(address, 'doge'),

  TRON: (address) => /^T[a-zA-Z0-9]{33}$/.test(address),
  SOL: (address) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address),

  ATOM: (address) => /^cosmos1[0-9a-z]{38}$/.test(address),

  DEFAULT: (address) => address.length > 10,
}

export function validateAddress(address: string, chain: string): boolean {
  const validator =
    chainValidators[chain.toUpperCase()] || chainValidators.DEFAULT
  return validator(address)
}
