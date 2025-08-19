'use client'

import { memo, useEffect, useState } from 'react'
import { type Address } from 'viem'
import { useAccount } from 'wagmi'
import { BalanceCard } from './BalanceCard'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'
import { AlertTriangle, Wallet } from 'lucide-react'

interface AccountListProps {
  className?: string
}

function AccountListComponent({ className }: AccountListProps) {
  const { addresses, isConnected } = useAccount()
  const [isMounted, setIsMounted] = useState(false)

  // Fix hydration issue by only rendering after mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Don't render anything until mounted to avoid hydration issues
  if (!isMounted) {
    return (
      <div className={cn("w-full", className)}>
        <Alert>
          <Wallet className="h-4 w-4" />
          <AlertDescription>
            Loading...
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // Show message when wallet is not connected
  if (!isConnected) {
    return (
      <div className={cn("w-full", className)}>
        <Alert>
          <Wallet className="h-4 w-4" />
          <AlertDescription>
            Connect your wallet to view account balances.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // Show message when no addresses are available
  if (!addresses || addresses.length === 0) {
    return (
      <div className={cn("w-full", className)}>
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No accounts found. Please check your wallet connection and ensure MetaMask is unlocked.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className={cn("w-full space-y-6", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Connected Accounts</h3>
          <p className="text-sm text-muted-foreground">
            {addresses.length} account{addresses.length !== 1 ? 's' : ''} connected
          </p>
        </div>
      </div>
      
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {addresses.map((address: Address) => (
          <BalanceCard 
            key={address} 
            account={address}
            className="h-fit transition-all duration-200 hover:shadow-lg"
          />
        ))}
      </div>
    </div>
  )
}

// Memoize the component to prevent unnecessary re-renders
export const AccountList = memo(AccountListComponent, (prevProps, nextProps) => {
  // Only re-render if className changes
  return prevProps.className === nextProps.className
})