import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ethers } from 'ethers'
import WAValidator from 'multicoin-address-validator'
import { chainValidators, validateAddress } from '@/utils/validators'

vi.mock('ethers', () => ({
  ethers: {
    utils: {
      isAddress: vi.fn(),
    },
  },
}))

vi.mock('multicoin-address-validator', () => ({
  default: {
    validate: vi.fn(),
  },
}))

describe('chainValidators', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should validate ETH, BSC, POLYGON using ethers.utils.isAddress', () => {
    ;(ethers.utils.isAddress as vi.Mock).mockReturnValue(true)

    expect(chainValidators.ETH('0x123')).toBe(true)
    expect(chainValidators.BSC('0xabc')).toBe(true)
    expect(chainValidators.POLYGON('0xdef')).toBe(true)

    expect(ethers.utils.isAddress).toHaveBeenCalledTimes(3)
    expect(ethers.utils.isAddress).toHaveBeenCalledWith('0x123')
  })

  it('should validate BTC, LTC, DOGE using WAValidator', () => {
    ;(WAValidator.validate as vi.Mock).mockImplementation(
      (addr, coin) => coin === 'btc' && addr === 'btcAddress'
    )

    expect(chainValidators.BTC('btcAddress')).toBe(true)
    expect(chainValidators.BTC('wrong')).toBe(false)

    expect(chainValidators.LTC('ltcAddress')).toBe(false) // not mocked as true
    expect(chainValidators.DOGE('dogeAddress')).toBe(false) // not mocked as true

    expect(WAValidator.validate).toHaveBeenCalledWith('btcAddress', 'btc')
  })

  it('should validate TRON addresses correctly', () => {
    expect(chainValidators.TRON('T123456789012345678901234567890123')).toBe(
      true
    )
    expect(chainValidators.TRON('X123')).toBe(false)
  })

  it('should validate SOL addresses correctly', () => {
    expect(chainValidators.SOL('4Nd1m9N4KGLs2h1m6Knf3B7FQ9cYvYH2G')).toBe(false)
    expect(chainValidators.SOL('invalid')).toBe(false)
  })

  it('should validate ATOM addresses correctly', () => {
    expect(
      chainValidators.ATOM('cosmos1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq')
    ).toBe(false)
    expect(chainValidators.ATOM('cosmos1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq')).toBe(
      false
    )
    expect(chainValidators.ATOM('cosmos1short')).toBe(false)
  })

  it('should validate DEFAULT addresses with length > 10', () => {
    expect(chainValidators.DEFAULT('12345678901')).toBe(true)
    expect(chainValidators.DEFAULT('short')).toBe(false)
  })
})

describe('validateAddress', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should use the correct chain validator', () => {
    ;(ethers.utils.isAddress as vi.Mock).mockReturnValue(true)

    expect(validateAddress('0x123', 'eth')).toBe(true)
    expect(ethers.utils.isAddress).toHaveBeenCalledWith('0x123')
  })

  it('should fallback to DEFAULT if chain is unknown', () => {
    expect(validateAddress('someverylongaddress', 'unknown')).toBe(true)
    expect(validateAddress('short', 'unknown')).toBe(false)
  })

  it('should handle uppercase and lowercase chain input', () => {
    ;(ethers.utils.isAddress as vi.Mock).mockReturnValue(true)
    expect(validateAddress('0xabc', 'Eth')).toBe(true)
    expect(validateAddress('0xabc', 'ETH')).toBe(true)
    expect(validateAddress('0xabc', 'eTh')).toBe(true)
  })

  it('should return false for invalid ETH address', () => {
    ;(ethers.utils.isAddress as vi.Mock).mockReturnValue(false)
    expect(validateAddress('invalid', 'ETH')).toBe(false)
  })

  it('should return false for invalid BTC address', () => {
    ;(WAValidator.validate as vi.Mock).mockReturnValue(false)
    expect(validateAddress('wrongbtc', 'BTC')).toBe(false)
  })
})
