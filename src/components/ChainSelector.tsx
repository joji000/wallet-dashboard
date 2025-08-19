'use client'

import { useAccount, useChainId, useSwitchChain } from 'wagmi'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { supportedChains } from '@/lib/chains'
import { ChevronDown, Check, Loader2, AlertTriangle, RefreshCw } from 'lucide-react'
import { useState, useCallback, useEffect } from 'react'
import { retry, chainSwitchRetryOptions, RetryError } from '@/lib/retry'
import { debounce } from '@/lib/debounce'
import { balanceCache } from '@/lib/cache'
import type { Chain } from 'viem'

export function ChainSelector() {
    const { isConnected } = useAccount()
    const currentChainId = useChainId()
    const { switchChain, isPending, error } = useSwitchChain()
    const [switchError, setSwitchError] = useState<string | null>(null)
    const [retryCount, setRetryCount] = useState(0)
    const [isMounted, setIsMounted] = useState(false)

    // Fix hydration issue by only rendering after mount
    useEffect(() => {
        setIsMounted(true)
    }, [])

    const currentChain = supportedChains.find(chain => chain.id === currentChainId)

    // Helper function to get user-friendly error messages
    const getUserFriendlyError = useCallback((error: Error): string => {
        const message = error.message.toLowerCase()

        if (message.includes('user rejected') || message.includes('user denied')) {
            return 'Chain switch was cancelled by user.'
        }
        if (message.includes('unsupported chain') || message.includes('unrecognized chain')) {
            return 'This network is not added to your wallet. Please add it manually.'
        }
        if (message.includes('network error') || message.includes('fetch failed')) {
            return 'Network connection error. Please check your internet connection.'
        }
        if (message.includes('timeout')) {
            return 'Request timed out. Please try again.'
        }
        if (message.includes('internal server error')) {
            return 'Wallet service error. Please try again.'
        }

        return 'Failed to switch network. Please try again.'
    }, [])

    const handleChainSwitch = useCallback(async (chain: Chain) => {
        try {
            setSwitchError(null)
            setRetryCount(0)

            // Clear cache when switching chains to ensure fresh data
            balanceCache.clearAll()

            await retry(
                () => new Promise<void>((resolve, reject) => {
                    try {
                        switchChain({ chainId: chain.id as typeof supportedChains[number]['id'] })
                        resolve()
                    } catch (error) {
                        reject(error)
                    }
                }),
                chainSwitchRetryOptions
            )
        } catch (err) {
            const error = err instanceof Error ? err : new Error(String(err))
            const errorMessage = getUserFriendlyError(error)
            const attempts = err instanceof RetryError ? err.attempts : 1

            setSwitchError(errorMessage)
            setRetryCount(attempts)
            console.error('Chain switch failed:', error)
        }
    }, [switchChain, getUserFriendlyError])

    // Debounce chain switching to prevent rapid successive calls
    const debouncedChainSwitch = useCallback(
        (chain: Chain) => {
            const debouncedFn = debounce(handleChainSwitch, 1000)
            debouncedFn(chain)
        },
        [handleChainSwitch]
    )

    const handleRetry = useCallback(() => {
        if (currentChain) {
            // Find a different chain to retry with, or retry with the same one
            const targetChain = supportedChains.find(chain => chain.id !== currentChainId) || supportedChains[0]
            handleChainSwitch(targetChain)
        }
    }, [currentChain, currentChainId, handleChainSwitch])

    // Don't render anything until mounted to avoid hydration issues
    if (!isMounted) {
        return <div className="space-y-4" /> // Return empty div with same structure
    }

    // Don't render if wallet is not connected
    if (!isConnected) {
        return <div className="space-y-4" /> // Return empty div with same structure
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                    Current Network
                </label>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="outline"
                            className="w-full justify-between"
                            disabled={isPending}
                        >
                            <div className="flex items-center space-x-2">
                                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                <span>
                                    {currentChain ? currentChain.name : 'Unknown Network'}
                                </span>
                            </div>
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent className="w-full min-w-[200px]">
                        {supportedChains.map((chain) => (
                            <DropdownMenuItem
                                key={chain.id}
                                onClick={() => debouncedChainSwitch(chain)}
                                className="flex items-center justify-between cursor-pointer"
                                disabled={isPending}
                            >
                                <div className="flex flex-col">
                                    <span className="font-medium">{chain.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {chain.nativeCurrency.symbol}
                                    </span>
                                </div>
                                {currentChainId === chain.id && (
                                    <Check className="h-4 w-4 text-primary" />
                                )}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Display chain switching error */}
            {(error || switchError) && (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                        <div className="space-y-2">
                            <div>
                                {switchError || error?.message || 'Failed to switch chain. Please try again.'}
                            </div>
                            {retryCount > 1 && (
                                <div className="text-xs opacity-75">
                                    Failed after {retryCount} attempts
                                </div>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRetry}
                                disabled={isPending}
                                className="mt-2"
                            >
                                {isPending ? (
                                    <>
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                        Retrying...
                                    </>
                                ) : (
                                    <>
                                        <RefreshCw className="h-3 w-3 mr-1" />
                                        Try Again
                                    </>
                                )}
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}

            {/* Display current chain info */}
            {currentChain && (
                <div className="text-xs text-muted-foreground space-y-1">
                    <p>Chain ID: {currentChain.id}</p>
                    <p>Native Currency: {currentChain.nativeCurrency.symbol}</p>
                </div>
            )}
        </div>
    )
}