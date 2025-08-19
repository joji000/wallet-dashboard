'use client'

import { useAccount, useConnect, useDisconnect } from 'wagmi'
import { metaMask } from 'wagmi/connectors'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useState, useEffect } from 'react'

export function WalletConnectButton() {
  const { address, isConnected } = useAccount()
  const { connect, isPending, error } = useConnect()
  const { disconnect } = useDisconnect()
  const [isMetaMaskInstalled, setIsMetaMaskInstalled] = useState<boolean | null>(null)

  // Check if MetaMask is installed
  useEffect(() => {
    const checkMetaMask = () => {
      if (typeof window !== 'undefined') {
        const isInstalled = typeof window.ethereum !== 'undefined' && 
                           window.ethereum.isMetaMask === true
        setIsMetaMaskInstalled(isInstalled)
      }
    }

    // Initial check with a small delay to show loading state
    const timer = setTimeout(() => {
      checkMetaMask()
    }, 100)
    
    // Listen for MetaMask installation
    const handleEthereum = () => checkMetaMask()
    window.addEventListener('ethereum#initialized', handleEthereum, { once: true })
    
    // Fallback check after a longer delay
    const fallbackTimer = setTimeout(checkMetaMask, 1000)

    return () => {
      clearTimeout(timer)
      clearTimeout(fallbackTimer)
      window.removeEventListener('ethereum#initialized', handleEthereum)
    }
  }, [])

  const handleConnect = () => {
    if (!isMetaMaskInstalled) {
      window.open('https://metamask.io/download/', '_blank')
      return
    }
    
    connect({ connector: metaMask() })
  }

  const handleDisconnect = () => {
    disconnect()
  }

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  // Show loading state while checking MetaMask installation
  if (isMetaMaskInstalled === null) {
    return (
      <Button disabled>
        Checking MetaMask...
      </Button>
    )
  }

  // Show MetaMask installation prompt
  if (!isMetaMaskInstalled) {
    return (
      <div className="space-y-4">
        <Alert>
          <AlertDescription>
            MetaMask is required to use this application. Please install MetaMask to continue.
          </AlertDescription>
        </Alert>
        <Button onClick={handleConnect} className="w-full">
          Install MetaMask
        </Button>
      </div>
    )
  }

  // Show connection error
  if (error) {
    return (
      <div className="space-y-4">
        <Alert variant="destructive">
          <AlertDescription>
            {error.message || 'Failed to connect wallet. Please try again.'}
          </AlertDescription>
        </Alert>
        <Button onClick={handleConnect} disabled={isPending} className="w-full">
          {isPending ? 'Connecting...' : 'Try Again'}
        </Button>
      </div>
    )
  }

  // Show connected state
  if (isConnected && address) {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Connected Account</p>
          <p className="font-mono text-lg">{formatAddress(address)}</p>
        </div>
        <Button onClick={handleDisconnect} variant="outline" className="w-full">
          Disconnect Wallet
        </Button>
      </div>
    )
  }

  // Show connect button
  return (
    <Button onClick={handleConnect} disabled={isPending} className="w-full">
      {isPending ? 'Connecting...' : 'Connect Wallet'}
    </Button>
  )
}