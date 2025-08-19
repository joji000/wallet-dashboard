import { useEffect, useState, useCallback } from 'react'
import { useAccount, useChainId } from 'wagmi'
import { readContract } from 'viem/actions'
import { createPublicClient, http, formatUnits, type Address } from 'viem'
import { holesky, optimismSepolia } from '@/lib/chains'
import { getTokensForChain, erc20Abi, type TokenConfig } from '@/lib/tokens'
import { retry, balanceRetryOptions, RetryError } from '@/lib/retry'
import { balanceCache } from '@/lib/cache'
import { debounceAsync } from '@/lib/debounce'
import { performanceMonitor } from '@/lib/performance'

interface TokenBalanceData {
  address: Address
  symbol: string
  decimals: number
  value: bigint
  formatted: string
  isLoading: boolean
  error: string | null
  lastUpdated?: number
  retryCount?: number
}

interface UseTokenBalancesReturn {
  tokenBalances: Record<Address, TokenBalanceData[]>
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
  retryFailed: () => Promise<void>
}

export function useTokenBalances(): UseTokenBalancesReturn {
  const { addresses } = useAccount()
  const chainId = useChainId()
  const [tokenBalances, setTokenBalances] = useState<Record<Address, TokenBalanceData[]>>({})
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
      return 'Invalid token contract address.'
    }
    if (message.includes('execution reverted')) {
      return 'Token contract error. The token may not exist on this network.'
    }
    if (message.includes('unsupported chain')) {
      return 'Unsupported network. Please switch to a supported testnet.'
    }
    
    return 'Unable to fetch token balance. Please try again.'
  }, [])

  const fetchTokenBalances = useCallback(async () => {
    if (!addresses || addresses.length === 0) {
      setTokenBalances({})
      return
    }

    performanceMonitor.startTimer('tokenFetchTime')
    setIsLoading(true)
    setError(null)

    try {
      const currentChain = getCurrentChain()
      const publicClient = createPublicClient({
        chain: currentChain,
        transport: http(),
      })

      // Get tokens for current chain
      const tokens = getTokensForChain(chainId)
      
      if (tokens.length === 0) {
        // No tokens configured for this chain
        const emptyBalances: Record<Address, TokenBalanceData[]> = {}
        addresses.forEach((address) => {
          emptyBalances[address] = []
        })
        setTokenBalances(emptyBalances)
        setIsLoading(false)
        return
      }

      // Fetch token balances for each address
      const addressBalancePromises = addresses.map(async (address) => {
        const tokenBalancePromises = tokens.map(async (token: TokenConfig) => {
          // Check cache first
          const cachedTokenBalance = balanceCache.getTokenBalance(address, chainId, token.address)
          if (cachedTokenBalance) {
            performanceMonitor.recordApiCall(true) // Cache hit
            return {
              ...cachedTokenBalance,
              isLoading: false,
              error: null,
              lastUpdated: Date.now(),
              retryCount: 0,
            }
          }

          // Set loading state for this specific token
          setTokenBalances(prev => ({
            ...prev,
            [address]: prev[address]?.map(t => 
              t.address === token.address 
                ? { ...t, isLoading: true, error: null }
                : t
            ) || []
          }))

          try {
            performanceMonitor.recordApiCall(false) // API call
            const balance = await retry(
              () => readContract(publicClient, {
                address: token.address,
                abi: erc20Abi,
                functionName: 'balanceOf',
                args: [address],
              }) as Promise<bigint>,
              balanceRetryOptions
            )

            const tokenBalanceData = {
              address: token.address,
              symbol: token.symbol,
              decimals: token.decimals,
              value: balance,
              formatted: formatUnits(balance, token.decimals),
              isLoading: false,
              error: null,
              lastUpdated: Date.now(),
              retryCount: 0,
            }

            // Cache the result
            balanceCache.setTokenBalance(address, chainId, token.address, tokenBalanceData)

            return tokenBalanceData
          } catch (err) {
            console.error(`Failed to fetch ${token.symbol} balance for ${address}:`, err)
            
            const error = err instanceof Error ? err : new Error(String(err))
            const retryCount = err instanceof RetryError ? err.attempts : 1
            
            return {
              address: token.address,
              symbol: token.symbol,
              decimals: token.decimals,
              value: BigInt(0),
              formatted: '0',
              isLoading: false,
              error: getUserFriendlyError(error),
              lastUpdated: Date.now(),
              retryCount,
            }
          }
        })

        const tokenBalances = await Promise.all(tokenBalancePromises)
        return { address, tokenBalances }
      })

      const results = await Promise.all(addressBalancePromises)
      
      const newTokenBalances: Record<Address, TokenBalanceData[]> = {}
      results.forEach(({ address, tokenBalances }) => {
        newTokenBalances[address] = tokenBalances
      })

      setTokenBalances(newTokenBalances)
      performanceMonitor.endTimer('tokenFetchTime')
    } catch (err) {
      console.error('Failed to fetch token balances:', err)
      const error = err instanceof Error ? err : new Error(String(err))
      setError(getUserFriendlyError(error))
      
      // Set error state for all addresses
      if (addresses) {
        const errorBalances: Record<Address, TokenBalanceData[]> = {}
        const tokens = getTokensForChain(chainId)
        
        addresses.forEach((address) => {
          errorBalances[address] = tokens.map((token) => ({
            address: token.address,
            symbol: token.symbol,
            decimals: token.decimals,
            value: BigInt(0),
            formatted: '0',
            isLoading: false,
            error: getUserFriendlyError(error),
            lastUpdated: Date.now(),
            retryCount: 1,
          }))
        })
        setTokenBalances(errorBalances)
      }
    } finally {
      setIsLoading(false)
    }
  }, [addresses, chainId, getCurrentChain, getUserFriendlyError])

  // Retry only failed token balances
  const retryFailed = useCallback(async () => {
    const failedTokens: Array<{ address: Address, tokenAddress: Address, token: TokenConfig }> = []
    
    addresses?.forEach(address => {
      tokenBalances[address]?.forEach(tokenBalance => {
        if (tokenBalance.error) {
          const tokens = getTokensForChain(chainId)
          const token = tokens.find(t => t.address === tokenBalance.address)
          if (token) {
            failedTokens.push({ address, tokenAddress: tokenBalance.address, token })
          }
        }
      })
    })
    
    if (failedTokens.length === 0) return

    setIsLoading(true)
    
    try {
      const currentChain = getCurrentChain()
      const publicClient = createPublicClient({
        chain: currentChain,
        transport: http(),
      })

      const retryPromises = failedTokens.map(async ({ address, tokenAddress, token }) => {
        // Set loading state for this specific token
        setTokenBalances(prev => ({
          ...prev,
          [address]: prev[address]?.map(t => 
            t.address === tokenAddress 
              ? { ...t, isLoading: true, error: null }
              : t
          ) || []
        }))

        try {
          const balance = await retry(
            () => readContract(publicClient, {
              address: token.address,
              abi: erc20Abi,
              functionName: 'balanceOf',
              args: [address],
            }) as Promise<bigint>,
            balanceRetryOptions
          )
          
          return {
            address,
            tokenAddress,
            data: {
              address: token.address,
              symbol: token.symbol,
              decimals: token.decimals,
              value: balance,
              formatted: formatUnits(balance, token.decimals),
              isLoading: false,
              error: null,
              lastUpdated: Date.now(),
              retryCount: 0,
            }
          }
        } catch (err) {
          console.error(`Retry failed for token ${token.symbol} balance ${address}:`, err)
          
          const error = err instanceof Error ? err : new Error(String(err))
          const currentTokenBalance = tokenBalances[address]?.find(t => t.address === tokenAddress)
          const previousRetryCount = currentTokenBalance?.retryCount || 0
          
          return {
            address,
            tokenAddress,
            data: {
              address: token.address,
              symbol: token.symbol,
              decimals: token.decimals,
              value: BigInt(0),
              formatted: '0',
              isLoading: false,
              error: getUserFriendlyError(error),
              lastUpdated: Date.now(),
              retryCount: previousRetryCount + 1,
            }
          }
        }
      })

      const results = await Promise.all(retryPromises)
      
      // Update only the retried token balances
      setTokenBalances(prev => {
        const updated = { ...prev }
        results.forEach(({ address, tokenAddress, data }) => {
          if (updated[address]) {
            updated[address] = updated[address].map(token =>
              token.address === tokenAddress ? data : token
            )
          }
        })
        return updated
      })
    } catch (err) {
      console.error('Token retry operation failed:', err)
    } finally {
      setIsLoading(false)
    }
  }, [addresses, tokenBalances, chainId, getCurrentChain, getUserFriendlyError])

  // Create debounced version of fetchTokenBalances to prevent rapid calls
  // Use shorter debounce in test environment or disable in tests
  const debounceTime = process.env.NODE_ENV === 'test' ? 0 : 500
  const debouncedFetchTokenBalances = useCallback(async () => {
    if (debounceTime === 0) {
      // No debouncing in tests
      return fetchTokenBalances()
    } else {
      // Use debouncing in production
      return debounceAsync(fetchTokenBalances, debounceTime)()
    }
  }, [fetchTokenBalances, debounceTime])

  // Fetch token balances when addresses or chain changes
  useEffect(() => {
    debouncedFetchTokenBalances()
  }, [addresses, chainId, debouncedFetchTokenBalances])

  return {
    tokenBalances,
    isLoading,
    error,
    refetch: fetchTokenBalances,
    retryFailed,
  }
}