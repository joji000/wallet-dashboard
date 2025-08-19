import { type Address } from 'viem'

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

interface BalanceCacheData {
  value: bigint
  formatted: string
  symbol: string
}

interface TokenBalanceCacheData {
  address: Address
  symbol: string
  decimals: number
  value: bigint
  formatted: string
}

class BalanceCache {
  private cache = new Map<string, CacheEntry<any>>()
  
  // Default TTL values (in milliseconds)
  private readonly DEFAULT_NATIVE_TTL = 30000 // 30 seconds for native balances
  private readonly DEFAULT_TOKEN_TTL = 60000 // 1 minute for token balances
  
  private getCacheKey(type: 'native' | 'token', address: Address, chainId: number, tokenAddress?: Address): string {
    if (type === 'native') {
      return `native:${address}:${chainId}`
    }
    return `token:${address}:${chainId}:${tokenAddress}`
  }
  
  private isExpired(entry: CacheEntry<any>): boolean {
    return Date.now() - entry.timestamp > entry.ttl
  }
  
  // Native balance caching
  setNativeBalance(address: Address, chainId: number, data: BalanceCacheData, ttl?: number): void {
    const key = this.getCacheKey('native', address, chainId)
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.DEFAULT_NATIVE_TTL
    })
  }
  
  getNativeBalance(address: Address, chainId: number): BalanceCacheData | null {
    const key = this.getCacheKey('native', address, chainId)
    const entry = this.cache.get(key)
    
    if (!entry || this.isExpired(entry)) {
      if (entry) {
        this.cache.delete(key)
      }
      return null
    }
    
    return entry.data
  }
  
  // Token balance caching
  setTokenBalance(address: Address, chainId: number, tokenAddress: Address, data: TokenBalanceCacheData, ttl?: number): void {
    const key = this.getCacheKey('token', address, chainId, tokenAddress)
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.DEFAULT_TOKEN_TTL
    })
  }
  
  getTokenBalance(address: Address, chainId: number, tokenAddress: Address): TokenBalanceCacheData | null {
    const key = this.getCacheKey('token', address, chainId, tokenAddress)
    const entry = this.cache.get(key)
    
    if (!entry || this.isExpired(entry)) {
      if (entry) {
        this.cache.delete(key)
      }
      return null
    }
    
    return entry.data
  }
  
  // Clear cache for specific address/chain combination
  clearAddressCache(address: Address, chainId?: number): void {
    const keysToDelete: string[] = []
    
    this.cache.forEach((_, key) => {
      if (chainId) {
        // Clear specific address + chain combination
        if (key.includes(`${address}:${chainId}`)) {
          keysToDelete.push(key)
        }
      } else {
        // Clear all entries for this address
        if (key.includes(address)) {
          keysToDelete.push(key)
        }
      }
    })
    
    keysToDelete.forEach(key => this.cache.delete(key))
  }
  
  // Clear all cache
  clearAll(): void {
    this.cache.clear()
  }
  
  // Get cache stats for debugging
  getStats(): { size: number; entries: Array<{ key: string; age: number; ttl: number }> } {
    const now = Date.now()
    const entries: Array<{ key: string; age: number; ttl: number }> = []
    
    this.cache.forEach((entry, key) => {
      entries.push({
        key,
        age: now - entry.timestamp,
        ttl: entry.ttl
      })
    })
    
    return {
      size: this.cache.size,
      entries
    }
  }
  
  // Clean up expired entries
  cleanup(): void {
    const keysToDelete: string[] = []
    
    this.cache.forEach((entry, key) => {
      if (this.isExpired(entry)) {
        keysToDelete.push(key)
      }
    })
    
    keysToDelete.forEach(key => this.cache.delete(key))
  }
}

// Export singleton instance
export const balanceCache = new BalanceCache()

// Auto cleanup every 5 minutes
if (typeof window !== 'undefined') {
  setInterval(() => {
    balanceCache.cleanup()
  }, 5 * 60 * 1000)
}