import { describe, it, expect, beforeEach, vi } from 'vitest'
import { balanceCache } from '@/lib/cache'
import { debounce, throttle, debounceAsync } from '@/lib/debounce'
import { performanceMonitor } from '@/lib/performance'

describe('Performance Optimizations', () => {
  beforeEach(() => {
    balanceCache.clearAll()
    performanceMonitor.reset()
    vi.clearAllMocks()
  })

  describe('Balance Cache', () => {
    it('should cache and retrieve native balance', () => {
      const address = '0x1234567890123456789012345678901234567890' as const
      const chainId = 17000
      const balanceData = {
        value: BigInt('1000000000000000000'),
        formatted: '1.0',
        symbol: 'ETH'
      }

      // Cache should be empty initially
      expect(balanceCache.getNativeBalance(address, chainId)).toBeNull()

      // Set cache
      balanceCache.setNativeBalance(address, chainId, balanceData)

      // Should retrieve from cache
      const cached = balanceCache.getNativeBalance(address, chainId)
      expect(cached).toEqual(balanceData)
    })

    it('should cache and retrieve token balance', () => {
      const address = '0x1234567890123456789012345678901234567890' as const
      const tokenAddress = '0x0987654321098765432109876543210987654321' as const
      const chainId = 17000
      const tokenData = {
        address: tokenAddress,
        symbol: 'DAI',
        decimals: 18,
        value: BigInt('1000000000000000000'),
        formatted: '1.0'
      }

      // Cache should be empty initially
      expect(balanceCache.getTokenBalance(address, chainId, tokenAddress)).toBeNull()

      // Set cache
      balanceCache.setTokenBalance(address, chainId, tokenAddress, tokenData)

      // Should retrieve from cache
      const cached = balanceCache.getTokenBalance(address, chainId, tokenAddress)
      expect(cached).toEqual(tokenData)
    })

    it('should expire cached entries after TTL', async () => {
      const address = '0x1234567890123456789012345678901234567890' as const
      const chainId = 17000
      const balanceData = {
        value: BigInt('1000000000000000000'),
        formatted: '1.0',
        symbol: 'ETH'
      }

      // Set cache with very short TTL
      balanceCache.setNativeBalance(address, chainId, balanceData, 10)

      // Should be available immediately
      expect(balanceCache.getNativeBalance(address, chainId)).toEqual(balanceData)

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 20))

      // Should be expired
      expect(balanceCache.getNativeBalance(address, chainId)).toBeNull()
    })

    it('should clear cache for specific address', () => {
      const address1 = '0x1234567890123456789012345678901234567890' as const
      const address2 = '0x0987654321098765432109876543210987654321' as const
      const chainId = 17000
      const balanceData = {
        value: BigInt('1000000000000000000'),
        formatted: '1.0',
        symbol: 'ETH'
      }

      // Set cache for both addresses
      balanceCache.setNativeBalance(address1, chainId, balanceData)
      balanceCache.setNativeBalance(address2, chainId, balanceData)

      // Clear cache for address1 only
      balanceCache.clearAddressCache(address1, chainId)

      // address1 should be cleared, address2 should remain
      expect(balanceCache.getNativeBalance(address1, chainId)).toBeNull()
      expect(balanceCache.getNativeBalance(address2, chainId)).toEqual(balanceData)
    })
  })

  describe('Debouncing', () => {
    it('should debounce function calls', async () => {
      const mockFn = vi.fn()
      const debouncedFn = debounce(mockFn, 100)

      // Call multiple times rapidly
      debouncedFn('call1')
      debouncedFn('call2')
      debouncedFn('call3')

      // Should not be called yet
      expect(mockFn).not.toHaveBeenCalled()

      // Wait for debounce
      await new Promise(resolve => setTimeout(resolve, 150))

      // Should be called only once with the last argument
      expect(mockFn).toHaveBeenCalledTimes(1)
      expect(mockFn).toHaveBeenCalledWith('call3')
    })

    it('should throttle function calls', async () => {
      const mockFn = vi.fn()
      const throttledFn = throttle(mockFn, 100)

      // Call multiple times rapidly
      throttledFn('call1')
      throttledFn('call2')
      throttledFn('call3')

      // Should be called immediately for the first call
      expect(mockFn).toHaveBeenCalledTimes(1)
      expect(mockFn).toHaveBeenCalledWith('call1')

      // Wait for throttle period
      await new Promise(resolve => setTimeout(resolve, 150))

      // Should be called again with the last argument
      expect(mockFn).toHaveBeenCalledTimes(2)
      expect(mockFn).toHaveBeenLastCalledWith('call3')
    })

    it('should debounce async functions', async () => {
      const mockAsyncFn = vi.fn().mockResolvedValue('result')
      const debouncedAsyncFn = debounceAsync(mockAsyncFn, 50)

      // Call the function and wait for it to complete
      const result = await debouncedAsyncFn('test')
      
      expect(result).toBe('result')
      expect(mockAsyncFn).toHaveBeenCalledTimes(1)
      expect(mockAsyncFn).toHaveBeenCalledWith('test')
    })
  })

  describe('Performance Monitor', () => {
    it('should track timing metrics', () => {
      performanceMonitor.startTimer('balanceFetchTime')
      
      // Simulate some work
      const start = performance.now()
      while (performance.now() - start < 10) {
        // Busy wait for 10ms
      }
      
      const duration = performanceMonitor.endTimer('balanceFetchTime')
      
      expect(duration).toBeGreaterThan(0)
      expect(performanceMonitor.getMetrics().balanceFetchTime).toBe(duration)
    })

    it('should track API call statistics', () => {
      // Record some API calls
      performanceMonitor.recordApiCall(false) // API call
      performanceMonitor.recordApiCall(true)  // Cache hit
      performanceMonitor.recordApiCall(false) // API call
      performanceMonitor.recordApiCall(true)  // Cache hit

      const metrics = performanceMonitor.getMetrics()
      
      expect(metrics.totalApiCalls).toBe(4)
      expect(metrics.cachedApiCalls).toBe(2)
      expect(metrics.cacheHitRate).toBe(50)
    })

    it('should reset metrics', () => {
      performanceMonitor.recordApiCall(false)
      performanceMonitor.startTimer('balanceFetchTime')
      performanceMonitor.endTimer('balanceFetchTime')

      let metrics = performanceMonitor.getMetrics()
      expect(metrics.totalApiCalls).toBe(1)
      expect(metrics.balanceFetchTime).toBeGreaterThan(0)

      performanceMonitor.reset()

      metrics = performanceMonitor.getMetrics()
      expect(metrics.totalApiCalls).toBe(0)
      expect(metrics.balanceFetchTime).toBe(0)
    })
  })
})