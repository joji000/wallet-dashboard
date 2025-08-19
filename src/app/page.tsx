'use client'

import { WalletConnectButton } from '@/components/WalletConnectButton'
import { ChainSelector } from '@/components/ChainSelector'
import { AccountList } from '@/components/AccountList'
import { ErrorBoundary, Web3ErrorBoundary } from '@/components/ErrorBoundary'
import { AccountListSkeleton } from '@/components/LoadingSpinner'
import { useAccount } from 'wagmi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Suspense, useEffect, useState } from 'react'

export default function Home() {
  const { isConnected } = useAccount()
  const [isMounted, setIsMounted] = useState(false)

  // Fix hydration issue by only rendering after mount
  useEffect(() => {
    setIsMounted(true)
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-5xl md:text-6xl">
              Crypto Wallet Dashboard
            </h1>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Connect your MetaMask wallet to view your cryptocurrency balances across Holesky and Optimism Sepolia testnets
            </p>
          </div>

          {/* Main Content */}
          <div className="space-y-8">
            {/* Wallet Connection Section */}
            <Card className="max-w-md mx-auto">
              <CardHeader className="text-center">
                <CardTitle className="text-xl">Wallet Connection</CardTitle>
                <CardDescription>
                  Connect your MetaMask wallet to get started
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Web3ErrorBoundary>
                  <WalletConnectButton />
                  {isMounted && isConnected && (
                    <ErrorBoundary>
                      <ChainSelector />
                    </ErrorBoundary>
                  )}
                </Web3ErrorBoundary>
              </CardContent>
            </Card>

            {/* Account Balances Section */}
            {isMounted && isConnected && (
              <div className="w-full">
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 text-center sm:text-left">
                    Account Balances
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 text-center sm:text-left mt-2">
                    View your native and token balances across connected accounts
                  </p>
                </div>
                <Web3ErrorBoundary>
                  <Suspense fallback={<AccountListSkeleton />}>
                    <AccountList className="w-full" />
                  </Suspense>
                </Web3ErrorBoundary>
              </div>
            )}

            {/* Getting Started Section - Only show when not connected */}
            {isMounted && !isConnected && (
              <div className="max-w-4xl mx-auto">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-center">Getting Started</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-6 md:grid-cols-3">
                      <div className="text-center space-y-2">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto">
                          <span className="text-blue-600 dark:text-blue-400 font-bold text-lg">1</span>
                        </div>
                        <h3 className="font-semibold">Connect Wallet</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Connect your MetaMask wallet to access your accounts
                        </p>
                      </div>
                      <div className="text-center space-y-2">
                        <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto">
                          <span className="text-green-600 dark:text-green-400 font-bold text-lg">2</span>
                        </div>
                        <h3 className="font-semibold">Select Network</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Switch between Holesky and Optimism Sepolia testnets
                        </p>
                      </div>
                      <div className="text-center space-y-2">
                        <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center mx-auto">
                          <span className="text-purple-600 dark:text-purple-400 font-bold text-lg">3</span>
                        </div>
                        <h3 className="font-semibold">View Balances</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          See your ETH and token balances across all accounts
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="mt-16 text-center text-sm text-slate-500 dark:text-slate-400">
            <p>
              This dashboard supports Holesky and Optimism Sepolia testnets only.
              <br />
              Your wallet data is never stored and remains private.
            </p>
          </footer>
        </div>
      </main>
    </div>
  )
}