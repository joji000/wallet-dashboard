import { describe, it, expect } from 'vitest'
import { Address } from 'viem'
import {
  formatAddress,
  formatBalance,
  formatBalanceWithSymbol,
  isSupportedChain,
  getChainById,
  getNativeCurrencySymbol,
  isValidAddress,
  getBlockExplorerUrl,
  getAddressExplorerLink,
} from '../utils'

describe('Address Formatting Utilities', () => {
  const testAddress = '0x1234567890123456789012345678901234567890' as Address

  describe('formatAddress', () => {
    it('should format address with default parameters', () => {
      const result = formatAddress(testAddress)
      expect(result).toBe('0x1234...7890')
    })

    it('should format address with custom start and end length', () => {
      const result = formatAddress(testAddress, 8, 6)
      expect(result).toBe('0x123456...567890')
    })

    it('should return original address if too short', () => {
      const shortAddress = '0x1234' as Address
      const result = formatAddress(shortAddress)
      expect(result).toBe(shortAddress)
    })

    it('should handle empty address', () => {
      const result = formatAddress('' as Address)
      expect(result).toBe('')
    })
  })

  describe('isValidAddress', () => {
    it('should validate correct Ethereum address', () => {
      expect(isValidAddress('0x1234567890123456789012345678901234567890')).toBe(true)
      expect(isValidAddress('0xA0b86a33E6441E8C8C7014b37d1d5b4e6F2b7e2d')).toBe(true)
    })

    it('should reject invalid addresses', () => {
      expect(isValidAddress('0x123')).toBe(false)
      expect(isValidAddress('1234567890123456789012345678901234567890')).toBe(false)
      expect(isValidAddress('0xGGGG567890123456789012345678901234567890')).toBe(false)
      expect(isValidAddress('')).toBe(false)
    })
  })
})

describe('Balance Formatting Utilities', () => {
  describe('formatBalance', () => {
    it('should format zero balance', () => {
      expect(formatBalance(0n, 18)).toBe('0')
    })

    it('should format ETH balance (18 decimals)', () => {
      const oneEth = 1000000000000000000n // 1 ETH in wei
      expect(formatBalance(oneEth, 18)).toBe('1')
    })

    it('should format USDC balance (6 decimals)', () => {
      const oneUsdc = 1000000n // 1 USDC
      expect(formatBalance(oneUsdc, 6)).toBe('1')
    })

    it('should format balance with custom display decimals', () => {
      const halfEth = 500000000000000000n // 0.5 ETH in wei
      expect(formatBalance(halfEth, 18, 2)).toBe('0.5')
    })

    it('should handle very small balances with scientific notation', () => {
      const verySmall = 1n // 1 wei
      const result = formatBalance(verySmall, 18)
      expect(result).toMatch(/^1\.00e-18$/)
    })

    it('should remove trailing zeros', () => {
      const balance = 1500000000000000000n // 1.5 ETH
      expect(formatBalance(balance, 18)).toBe('1.5')
    })
  })

  describe('formatBalanceWithSymbol', () => {
    it('should format balance with ETH symbol', () => {
      const oneEth = 1000000000000000000n
      expect(formatBalanceWithSymbol(oneEth, 18, 'ETH')).toBe('1 ETH')
    })

    it('should format balance with USDC symbol', () => {
      const oneUsdc = 1000000n
      expect(formatBalanceWithSymbol(oneUsdc, 6, 'USDC')).toBe('1 USDC')
    })

    it('should format zero balance with symbol', () => {
      expect(formatBalanceWithSymbol(0n, 18, 'DAI')).toBe('0 DAI')
    })
  })
})

describe('Chain Detection and Validation Utilities', () => {
  describe('isSupportedChain', () => {
    it('should return true for Holesky testnet', () => {
      expect(isSupportedChain(17000)).toBe(true)
    })

    it('should return true for Optimism Sepolia', () => {
      expect(isSupportedChain(11155420)).toBe(true)
    })

    it('should return false for unsupported chains', () => {
      expect(isSupportedChain(1)).toBe(false) // Ethereum mainnet
      expect(isSupportedChain(137)).toBe(false) // Polygon
      expect(isSupportedChain(999999)).toBe(false) // Non-existent chain
    })
  })

  describe('getChainById', () => {
    it('should return Holesky chain config', () => {
      const chain = getChainById(17000)
      expect(chain).toBeDefined()
      expect(chain?.name).toBe('Holesky')
      expect(chain?.id).toBe(17000)
    })

    it('should return Optimism Sepolia chain config', () => {
      const chain = getChainById(11155420)
      expect(chain).toBeDefined()
      expect(chain?.name).toBe('Optimism Sepolia')
      expect(chain?.id).toBe(11155420)
    })

    it('should return undefined for unsupported chain', () => {
      const chain = getChainById(999999)
      expect(chain).toBeUndefined()
    })
  })

  describe('getNativeCurrencySymbol', () => {
    it('should return ETH for Holesky', () => {
      expect(getNativeCurrencySymbol(17000)).toBe('ETH')
    })

    it('should return ETH for Optimism Sepolia', () => {
      expect(getNativeCurrencySymbol(11155420)).toBe('ETH')
    })

    it('should return ETH as default for unsupported chain', () => {
      expect(getNativeCurrencySymbol(999999)).toBe('ETH')
    })
  })

  describe('getBlockExplorerUrl', () => {
    it('should return Holesky explorer URL', () => {
      const url = getBlockExplorerUrl(17000)
      expect(url).toBe('https://holesky.etherscan.io')
    })

    it('should return Optimism Sepolia explorer URL', () => {
      const url = getBlockExplorerUrl(11155420)
      expect(url).toBe('https://sepolia-optimism.etherscan.io')
    })

    it('should return empty string for unsupported chain', () => {
      const url = getBlockExplorerUrl(999999)
      expect(url).toBe('')
    })
  })

  describe('getAddressExplorerLink', () => {
    const testAddress = '0x1234567890123456789012345678901234567890' as Address

    it('should create Holesky explorer link', () => {
      const link = getAddressExplorerLink(testAddress, 17000)
      expect(link).toBe(`https://holesky.etherscan.io/address/${testAddress}`)
    })

    it('should create Optimism Sepolia explorer link', () => {
      const link = getAddressExplorerLink(testAddress, 11155420)
      expect(link).toBe(`https://sepolia-optimism.etherscan.io/address/${testAddress}`)
    })

    it('should return empty string for unsupported chain', () => {
      const link = getAddressExplorerLink(testAddress, 999999)
      expect(link).toBe('')
    })
  })
})