'use client'

import { memo } from 'react'
import { type Address } from 'viem'
import { useBalances } from '@/hooks/useBalances'
import { useTokenBalances } from '@/hooks/useTokenBalances'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { cn, formatAddress, formatBalance } from '@/lib/utils'
import { RefreshCw, AlertTriangle, Clock } from 'lucide-react'

interface BalanceCardProps {
  account: Address
  className?: string
}

function BalanceCardComponent({ account, className }: BalanceCardProps) {
  const { 
    balances, 
    isLoading: nativeLoading, 
    refetch: refetchNative, 
    retryFailed: retryFailedNative 
  } = useBalances()
  const { 
    tokenBalances, 
    isLoading: tokenLoading, 
    refetch: refetchTokens, 
    retryFailed: retryFailedTokens 
  } = useTokenBalances()

  const nativeBalance = balances[account]
  const accountTokenBalances = tokenBalances[account] || []
  
  const isLoading = nativeLoading || tokenLoading
  const hasError = nativeBalance?.error || accountTokenBalances.some(token => token.error)
  const hasFailedItems = nativeBalance?.error || accountTokenBalances.some(token => token.error)



  // Format last updated time
  const formatLastUpdated = (timestamp?: number) => {
    if (!timestamp) return null
    const now = Date.now()
    const diff = now - timestamp
    const minutes = Math.floor(diff / 60000)
    
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return 'Over 24h ago'
  }

  const handleRefresh = async () => {
    await Promise.all([refetchNative(), refetchTokens()])
  }

  const handleRetryFailed = async () => {
    await Promise.all([retryFailedNative(), retryFailedTokens()])
  }

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-medium">
          {formatAddress(account)}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Native Balance Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-muted-foreground">Native Balance</h4>
            {nativeBalance?.lastUpdated && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {formatLastUpdated(nativeBalance.lastUpdated)}
              </div>
            )}
          </div>
          
          {nativeBalance?.isLoading ? (
            <LoadingSpinner size="sm" text="Loading balance..." />
          ) : nativeBalance?.error ? (
            <div className="space-y-2">
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  {nativeBalance.error}
                  {nativeBalance.retryCount && nativeBalance.retryCount > 1 && (
                    <span className="block mt-1 text-xs opacity-75">
                      Failed after {nativeBalance.retryCount} attempts
                    </span>
                  )}
                </AlertDescription>
              </Alert>
            </div>
          ) : nativeBalance ? (
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">{nativeBalance.symbol}</span>
              <span className="text-sm font-mono">
                {formatBalance(BigInt(nativeBalance.value || 0), 18, 4)}
              </span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">No balance data</span>
          )}
        </div>

        {/* Token Balances Section */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">Token Balances</h4>
          {tokenLoading ? (
            <LoadingSpinner size="sm" text="Loading tokens..." />
          ) : accountTokenBalances.length === 0 ? (
            <span className="text-sm text-muted-foreground">No tokens configured for this chain</span>
          ) : (
            <div className="space-y-2">
              {accountTokenBalances.map((token) => (
                <div key={token.address} className="space-y-1">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{token.symbol}</span>
                      {token.isLoading && (
                        <LoadingSpinner size="sm" />
                      )}
                    </div>
                    {token.error ? (
                      <div className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3 text-destructive" />
                        <span className="text-xs text-destructive">Error</span>
                      </div>
                    ) : (
                      <div className="text-right">
                        <span className="text-sm font-mono">
                          {formatBalance(BigInt(token.value || 0), token.decimals, token.decimals === 6 ? 2 : 4)}
                        </span>
                        {token.lastUpdated && (
                          <div className="text-xs text-muted-foreground">
                            {formatLastUpdated(token.lastUpdated)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {token.error && (
                    <Alert variant="destructive" className="py-2">
                      <AlertDescription className="text-xs">
                        {token.error}
                        {token.retryCount && token.retryCount > 1 && (
                          <span className="block mt-1 opacity-75">
                            Failed after {token.retryCount} attempts
                          </span>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-2 space-y-2">
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={isLoading}
              className="flex-1"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span className="ml-2">Refreshing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh All
                </>
              )}
            </Button>
            
            {hasFailedItems && (
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={handleRetryFailed}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Retrying...</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Retry Failed
                  </>
                )}
              </Button>
            )}
          </div>
          
          {/* Global error message */}
          {hasError && !isLoading && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Some balances could not be loaded. Check your network connection and try again.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Memoize the component to prevent unnecessary re-renders
export const BalanceCard = memo(BalanceCardComponent, (prevProps, nextProps) => {
  // Only re-render if the account address changes
  return prevProps.account === nextProps.account && prevProps.className === nextProps.className
})