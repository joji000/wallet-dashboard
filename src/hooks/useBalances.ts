import { useEffect, useState, useCallback } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { getBalance } from 'viem/actions'
import { createPublicClient, http, formatEther, type Address } from 'viem'
import { holesky, optimismSepolia } from '@/lib/chains'
import { retry, balanceRetryOptions, RetryError } from '@/lib/retry'
import { balanceCache } from '@/lib/cache'
import { debounceAsync } from '@/lib/debounce'
import { performanceMonitor } from '@/lib/performance'

interface BalanceData {
  value: bigint
  formatted: string
  symbol: string
  isLoading: boolean
  error: string | null
  lastUpdated?: number
  retryCount?: number
}

interface UseBalancesReturn {
  balances: Record<Address, BalanceData>
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
  retryFailed: () => Promise<void>
}

export function useBalances(): UseBalancesReturn {
  const { addresses } = useAccount()
  const chainId = useChainId()
  const [balances, setBalances] = useState<Record<Address, BalanceData>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Get the current chain configuration
  const getCurrentChain = useCallback(() => {
    switch (chainId) {
      case holesky.id:
        return holesky
      case optimismSepolia.id:
        return optimismSepolia
      default:
        return holesky // Default fallback
    }
  }, [chainId])

  // Helper function to get user-friendly error messages
  const getUserFriendlyError = useCallback((error: Error): string => {
    const message = error.message.toLowerCase()
    
    if (message.includes('network error') || message.includes('fetch failed')) {
      return 'Network connection error. Please check your internet connection.'
    }
    if (message.includes('rate limit') || message.includes('too many requests')) {
      return 'Too many requests. Please wait a moment and try again.'
    }
    if (message.includes('timeout')) {
      return 'Request timed out. The network may be slow.'
    }
    if (message.includes('internal server error') || message.includes('bad gateway')) {
      return 'RPC server error. Please try again later.'
    }
    if (message.includes('invalid address')) {
      return 'Invalid wallet address detected.'
    }
    if (message.includes('unsupported chain')) {
      return 'Unsupported network. Please switch to a supported testnet.'
    }
    
    return 'Unable to fetch balance. Please try again.'
  }, [])

  const fetchBalances = useCallback(async () => {
    if (!addresses || addresses.length === 0) {
      setBalances({})
      return
    }

    performanceMonitor.startTimer('balanceFetchTime')
    setIsLoading(true)
    setError(null)

    try {
      const currentChain = getCurrentChain()
      const publicClient = createPublicClient({
        chain: currentChain,
        transport: http(),
      })

      const balancePromises = addresses.map(async (address) => {
        // Check cache first
        const cachedBalance = balanceCache.getNativeBalance(address, chainId)
        if (cachedBalance) {
          performanceMonitor.recordApiCall(true) // Cache hit
          return {
            address,
            data: {
              value: cachedBalance.value,
              formatted: cachedBalance.formatted,
              symbol: cachedBalance.symbol,
              isLoading: false,
              error: null,
              lastUpdated: Date.now(),
              retryCount: 0,
            }
          }
        }

        // Set loading state for this specific address
        setBalances(prev => ({
          ...prev,
          [address]: {
            ...prev[address],
            isLoading: true,
            error: null,
          }
        }))

        try {
          performanceMonitor.recordApiCall(false) // API call
          const balance = await retry(
            () => getBalance(publicClient, { address }),
            balanceRetryOptions
          )
          
          const balanceData = {
            value: balance,
            formatted: formatEther(balance),
            symbol: currentChain.nativeCurrency.symbol,
          }

          // Cache the result
          balanceCache.setNativeBalance(address, chainId, balanceData)
          
          return {
            address,
            data: {
              ...balanceData,
              isLoading: false,
              error: null,
              lastUpdated: Date.now(),
              retryCount: 0,
            }
          }
        } catch (err) {
          console.error(`Failed to fetch balance for ${address}:`, err)
          
          const error = err instanceof Error ? err : new Error(String(err))
          const retryCount = err instanceof RetryError ? err.attempts : 1
          
          return {
            address,
            data: {
              value: BigInt(0),
              formatted: '0',
              symbol: currentChain.nativeCurrency.symbol,
              isLoading: false,
              error: getUserFriendlyError(error),
              lastUpdated: Date.now(),
              retryCount,
            }
          }
        }
      })

      const results = await Promise.all(balancePromises)
      
      const newBalances: Record<Address, BalanceData> = {}
      results.forEach(({ address, data }) => {
        newBalances[address] = data
      })

      setBalances(newBalances)
      performanceMonitor.endTimer('balanceFetchTime')
    } catch (err) {
      console.error('Failed to fetch balances:', err)
      const error = err instanceof Error ? err : new Error(String(err))
      setError(getUserFriendlyError(error))
      
      // Set error state for all addresses
      if (addresses) {
        const errorBalances: Record<Address, BalanceData> = {}
        const currentChain = getCurrentChain()
        addresses.forEach((address) => {
          errorBalances[address] = {
            value: BigInt(0),
            formatted: '0',
            symbol: currentChain.nativeCurrency.symbol,
            isLoading: false,
            error: getUserFriendlyError(error),
            lastUpdated: Date.now(),
            retryCount: 1,
          }
        })
        setBalances(errorBalances)
      }
    } finally {
      setIsLoading(false)
      performanceMonitor.logSummary()
    }
  }, [addresses, chainId, getCurrentChain, getUserFriendlyError])

  // Create debounced version of fetchBalances to prevent rapid calls
  // Use shorter debounce in test environment or disable in tests
  const debounceTime = process.env.NODE_ENV === 'test' ? 0 : 500
  const debouncedFetchBalances = useCallback(async () => {
    if (debounceTime === 0) {
      // No debouncing in tests
      return fetchBalances()
    } else {
      // Use debouncing in production
      return debounceAsync(fetchBalances, debounceTime)()
    }
  }, [fetchBalances, debounceTime])

  // Retry only failed balances
  const retryFailed = useCallback(async () => {
    const failedAddresses = addresses?.filter(address => 
      balances[address]?.error
    ) || []
    
    if (failedAddresses.length === 0) return

    setIsLoading(true)
    
    try {
      const currentChain = getCurrentChain()
      const publicClient = createPublicClient({
        chain: currentChain,
        transport: http(),
      })

      const retryPromises = failedAddresses.map(async (address) => {
        // Set loading state for this specific address
        setBalances(prev => ({
          ...prev,
          [address]: {
            ...prev[address],
            isLoading: true,
            error: null,
          }
        }))

        try {
          const balance = await retry(
            () => getBalance(publicClient, { address }),
            balanceRetryOptions
          )
          
          return {
            address,
            data: {
              value: balance,
              formatted: formatEther(balance),
              symbol: currentChain.nativeCurrency.symbol,
              isLoading: false,
              error: null,
              lastUpdated: Date.now(),
              retryCount: 0,
            }
          }
        } catch (err) {
          console.error(`Retry failed for balance ${address}:`, err)
          
          const error = err instanceof Error ? err : new Error(String(err))
          const previousRetryCount = balances[address]?.retryCount || 0
          
          return {
            address,
            data: {
              ...balances[address],
              isLoading: false,
              error: getUserFriendlyError(error),
              lastUpdated: Date.now(),
              retryCount: previousRetryCount + 1,
            }
          }
        }
      })

      const results = await Promise.all(retryPromises)
      
      // Update only the retried balances
      setBalances(prev => {
        const updated = { ...prev }
        results.forEach(({ address, data }) => {
          updated[address] = data
        })
        return updated
      })
    } catch (err) {
      console.error('Retry operation failed:', err)
    } finally {
      setIsLoading(false)
    }
  }, [addresses, balances, getCurrentChain, getUserFriendlyError])

  // Fetch balances when addresses or chain changes
  useEffect(() => {
    debouncedFetchBalances()
  }, [addresses, chainId, debouncedFetchBalances])

  // Create a refetch function that bypasses cache
  const refetchBalances = useCallback(async () => {
    // Clear cache for current addresses to force fresh fetch
    if (addresses) {
      addresses.forEach(address => {
        balanceCache.clearAddressCache(address, chainId)
      })
    }
    return fetchBalances()
  }, [fetchBalances, addresses, chainId])

  return {
    balances,
    isLoading,
    error,
    refetch: refetchBalances,
    retryFailed,
  }
}