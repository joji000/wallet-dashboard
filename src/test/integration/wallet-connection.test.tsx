import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WalletConnectButton } from '@/components/WalletConnectButton'
import { ChainSelector } from '@/components/ChainSelector'
import { AccountList } from '@/components/AccountList'
import { config } from '@/lib/wagmi-config'
import * as wagmi from 'wagmi'

// Mock wagmi hooks for integration testing
vi.mock('wagmi', async () => {
  const actual = await vi.importActual('wagmi')
  return {
    ...actual,
    useAccount: vi.fn(),
    useConnect: vi.fn(),
    useDisconnect: vi.fn(),
    useChainId: vi.fn(),
    useSwitchChain: vi.fn(),
  }
})

// Mock viem functions
vi.mock('viem/actions', () => ({
  getBalance: vi.fn(),
  readContract: vi.fn(),
}))

vi.mock('viem', async () => {
  const actual = await vi.importActual('viem')
  return {
    ...actual,
    createPublicClient: vi.fn(() => ({})),
    formatEther: vi.fn((value: bigint) => (Number(value) / 1e18).toString()),
    formatUnits: vi.fn((value: bigint, decimals: number) => {
      const divisor = BigInt(10 ** decimals)
      return (Number(value) / Number(divisor)).toString()
    }),
  }
})

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <WagmiProvider config={config}>
        {children}
      </WagmiProvider>
    </QueryClientProvider>
  )
}

describe('Wallet Connection Integration Tests', () => {
  const mockConnect = vi.fn()
  const mockDisconnect = vi.fn()
  const mockSwitchChain = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock MetaMask as installed
    Object.defineProperty(window, 'ethereum', {
      writable: true,
      value: {
        isMetaMask: true,
        request: vi.fn(),
      },
    })

    // Default mock implementations
    vi.mocked(wagmi.useAccount).mockReturnValue({
      address: undefined,
      addresses: [],
      isConnected: false,
      isConnecting: false,
      isDisconnected: true,
    } as any)
    
    vi.mocked(wagmi.useConnect).mockReturnValue({
      connect: mockConnect,
      isPending: false,
      error: null,
      connectors: [],
    } as any)
    
    vi.mocked(wagmi.useDisconnect).mockReturnValue({
      disconnect: mockDisconnect,
    } as any)

    vi.mocked(wagmi.useChainId).mockReturnValue(17000) // Holesky

    vi.mocked(wagmi.useSwitchChain).mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: false,
      error: null,
    } as any)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Complete Wallet Connection Flow', () => {
    it('should handle complete connection flow from disconnected to connected state', async () => {
      const { rerender } = render(
        <TestWrapper>
          <WalletConnectButton />
          <AccountList />
        </TestWrapper>
      )

      // Initially disconnected
      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
      })

      // Click connect button
      const connectButton = screen.getByText('Connect Wallet')
      fireEvent.click(connectButton)

      expect(mockConnect).toHaveBeenCalledWith({ connector: expect.any(Function) })

      // Simulate connection success
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: '0x1234567890123456789012345678901234567890',
        addresses: ['0x1234567890123456789012345678901234567890'],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      rerender(
        <TestWrapper>
          <WalletConnectButton />
          <AccountList />
        </TestWrapper>
      )

      // Should show connected state
      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getAllByText('0x1234...7890')).toHaveLength(2) // One in wallet button, one in account list
        expect(screen.getByText('Disconnect Wallet')).toBeInTheDocument()
      })

      // Should show account in AccountList
      await waitFor(() => {
        expect(screen.getByText('Connected Accounts')).toBeInTheDocument()
      })
    })

    it('should handle connection errors gracefully', async () => {
      const connectionError = new Error('User rejected the request')
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: false,
        error: connectionError,
        connectors: [],
      } as any)

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('User rejected the request')).toBeInTheDocument()
        expect(screen.getByText('Try Again')).toBeInTheDocument()
      })

      // Click try again
      const tryAgainButton = screen.getByText('Try Again')
      fireEvent.click(tryAgainButton)

      expect(mockConnect).toHaveBeenCalledWith({ connector: expect.any(Function) })
    })

    it('should handle disconnection flow', async () => {
      // Start with connected state
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: '0x1234567890123456789012345678901234567890',
        addresses: ['0x1234567890123456789012345678901234567890'],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      const { rerender } = render(
        <TestWrapper>
          <WalletConnectButton />
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Disconnect Wallet')).toBeInTheDocument()
      })

      // Click disconnect
      const disconnectButton = screen.getByText('Disconnect Wallet')
      fireEvent.click(disconnectButton)

      expect(mockDisconnect).toHaveBeenCalled()

      // Simulate disconnection
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      rerender(
        <TestWrapper>
          <WalletConnectButton />
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
      })
    })
  })

  describe('Multiple Account Handling', () => {
    it('should display multiple connected accounts', async () => {
      const addresses = [
        '0x1234567890123456789012345678901234567890',
        '0x0987654321098765432109876543210987654321',
        '0xabcdefabcdefabcdefabcdefabcdefabcdefabcdef',
      ]

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: addresses[0],
        addresses,
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
        expect(screen.getByText('0x0987...4321')).toBeInTheDocument()
        expect(screen.getByText('0xabcd...cdef')).toBeInTheDocument()
      })

      // Check that addresses are displayed correctly
      expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
      expect(screen.getByText('0x0987...4321')).toBeInTheDocument()
      expect(screen.getByText('0xabcd...cdef')).toBeInTheDocument()
    })
  })

  describe('MetaMask Detection Integration', () => {
    it('should handle MetaMask not installed scenario', async () => {
      // Mock MetaMask as not installed
      Object.defineProperty(window, 'ethereum', {
        writable: true,
        value: undefined,
      })

      const mockOpen = vi.fn()
      Object.defineProperty(window, 'open', {
        writable: true,
        value: mockOpen,
      })

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText(/MetaMask is required to use this application/)).toBeInTheDocument()
        expect(screen.getByText('Install MetaMask')).toBeInTheDocument()
      })

      // Click install button
      const installButton = screen.getByText('Install MetaMask')
      fireEvent.click(installButton)

      expect(mockOpen).toHaveBeenCalledWith('https://metamask.io/download/', '_blank')
    })

    it('should detect MetaMask installation and show connect button', async () => {
      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
      })
    })
  })

  describe('Loading States Integration', () => {
    it('should show loading state during connection', async () => {
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: true,
        error: null,
        connectors: [],
      } as any)

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connecting...')).toBeInTheDocument()
      })
    })

    it('should show checking MetaMask state initially', async () => {
      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      expect(screen.getByText('Checking MetaMask...')).toBeInTheDocument()
    })
  })
})