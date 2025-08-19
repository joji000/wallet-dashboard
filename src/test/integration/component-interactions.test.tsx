import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WalletConnectButton } from '@/components/WalletConnectButton'
import { ChainSelector } from '@/components/ChainSelector'
import { AccountList } from '@/components/AccountList'
import { config } from '@/lib/wagmi-config'
import * as wagmi from 'wagmi'
import { getBalance, readContract } from 'viem/actions'

// Mock wagmi hooks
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

// Mock token configurations
vi.mock('@/lib/tokens', () => ({
  getTokensForChain: vi.fn(() => [
    {
      address: '0xTokenDAI',
      symbol: 'DAI',
      decimals: 18,
      chainId: 17000,
      name: 'Dai Stablecoin',
    },
    {
      address: '0xTokenUSDC',
      symbol: 'USDC',
      decimals: 6,
      chainId: 17000,
      name: 'USD Coin',
    },
  ]),
  erc20Abi: [],
}))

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

// Full dashboard component for integration testing
const DashboardTestComponent = () => (
  <div className="container mx-auto p-4">
    <div className="mb-6">
      <WalletConnectButton />
    </div>
    <div className="mb-6">
      <ChainSelector />
    </div>
    <div>
      <AccountList />
    </div>
  </div>
)

describe('Component Interactions Integration Tests', () => {
  const mockConnect = vi.fn()
  const mockDisconnect = vi.fn()
  const mockSwitchChain = vi.fn()
  const mockGetBalance = getBalance as vi.Mock
  const mockReadContract = readContract as vi.Mock
  const mockAddress = '0x1234567890123456789012345678901234567890'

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

    // Mock successful balance responses
    mockGetBalance.mockResolvedValue(BigInt('1000000000000000000')) // 1 ETH
    mockReadContract.mockResolvedValue(BigInt('1000000000000000000')) // 1 token
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Complete User Journey', () => {
    it('should handle complete user flow: connect → switch chain → view balances → disconnect', async () => {
      // Start disconnected
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      const { rerender } = render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // Step 1: Initial state - should show connect button, no chain selector, no accounts
      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
        expect(screen.getByText('Connect your wallet to view account balances.')).toBeInTheDocument()
      })

      // Chain selector should be disabled when not connected
      const chainButton = screen.getByRole('button', { name: /holesky/i })
      expect(chainButton).toBeDisabled()

      // Step 2: Connect wallet
      const connectButton = screen.getByText('Connect Wallet')
      fireEvent.click(connectButton)
      expect(mockConnect).toHaveBeenCalled()

      // Simulate successful connection
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      rerender(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // Step 3: After connection - should show connected state and enable chain selector
      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
      })

      // Chain selector should now be enabled
      const enabledChainButton = screen.getByRole('button', { name: /holesky/i })
      expect(enabledChainButton).not.toBeDisabled()

      // Should fetch and display balances
      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })

      // Step 4: Switch chain
      fireEvent.click(enabledChainButton)
      
      await waitFor(() => {
        const optimismOption = screen.getByText('Optimism Sepolia')
        fireEvent.click(optimismOption)
      })

      expect(mockSwitchChain).toHaveBeenCalledWith({ chainId: 11155420 })

      // Simulate successful chain switch
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // Should show new chain and refetch balances
      await waitFor(() => {
        expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
      })

      // Step 5: Disconnect wallet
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
          <DashboardTestComponent />
        </TestWrapper>
      )

      // Should return to initial state
      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
        expect(screen.getByText('Connect your wallet to view account balances.')).toBeInTheDocument()
      })

      // Chain selector should be disabled again
      const disabledChainButton = screen.getByRole('button', { name: /optimism sepolia/i })
      expect(disabledChainButton).toBeDisabled()
    })
  })

  describe('Component State Synchronization', () => {
    it('should synchronize all components when wallet connection state changes', async () => {
      // Start disconnected
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      const { rerender } = render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // All components should reflect disconnected state
      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
        expect(screen.getByText('Connect your wallet to view account balances.')).toBeInTheDocument()
      })

      // Connect wallet
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      rerender(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // All components should reflect connected state
      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
      })

      // Chain selector should be enabled
      const chainButton = screen.getByRole('button', { name: /holesky/i })
      expect(chainButton).not.toBeDisabled()
    })

    it('should synchronize all components when chain changes', async () => {
      // Start connected on Holesky
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      const { rerender } = render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })

      // Switch to Optimism Sepolia
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // All components should reflect new chain
      await waitFor(() => {
        expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
      })

      // Should trigger balance refetch
      expect(mockGetBalance).toHaveBeenCalled()
    })
  })

  describe('Error State Propagation', () => {
    it('should handle connection errors without affecting other components', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      const connectionError = new Error('User rejected the request')
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: false,
        error: connectionError,
        connectors: [],
      } as any)

      render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('User rejected the request')).toBeInTheDocument()
        expect(screen.getByText('Connect your wallet to view account balances.')).toBeInTheDocument()
      })

      // Chain selector should still be disabled
      const chainButton = screen.getByRole('button', { name: /holesky/i })
      expect(chainButton).toBeDisabled()
    })

    it('should handle chain switch errors without affecting wallet connection', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      const switchError = new Error('User rejected the request')
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: false,
        error: switchError,
      } as any)

      render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('User rejected the request')).toBeInTheDocument()
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
      })
    })

    it('should handle balance fetch errors without affecting other functionality', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      mockGetBalance.mockRejectedValue(new Error('Network error'))
      mockReadContract.mockRejectedValue(new Error('Contract error'))

      render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
        expect(screen.getByText('Unable to fetch balance. Please try again.')).toBeInTheDocument()
      })

      // Wallet connection and chain selector should still work
      const chainButton = screen.getByRole('button', { name: /holesky/i })
      expect(chainButton).not.toBeDisabled()
    })
  })

  describe('Loading State Coordination', () => {
    it('should show appropriate loading states across components', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: true, // Connecting state
        isDisconnected: false,
      } as any)

      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: true,
        error: null,
        connectors: [],
      } as any)

      render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connecting...')).toBeInTheDocument()
      })

      // Chain selector should be disabled during connection
      const chainButton = screen.getByRole('button', { name: /holesky/i })
      expect(chainButton).toBeDisabled()
    })

    it('should show loading states during chain switching', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: true,
        error: null,
      } as any)

      render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Switching...')).toBeInTheDocument()
      })

      // Chain selector should be disabled during switching
      const chainButton = screen.getByRole('button')
      expect(chainButton).toBeDisabled()
    })
  })

  describe('Multiple Account Interactions', () => {
    it('should handle multiple accounts with individual balance states', async () => {
      const addresses = [
        '0x1234567890123456789012345678901234567890',
        '0x0987654321098765432109876543210987654321',
      ]

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: addresses[0],
        addresses,
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      // Mock different balance responses for each address
      mockGetBalance
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // 1 ETH for first
        .mockRejectedValueOnce(new Error('Network error')) // Error for second

      render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
        expect(screen.getByText('0x0987...4321')).toBeInTheDocument()
      })

      // First account should show balance
      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance
      })

      // Second account should show error
      await waitFor(() => {
        expect(screen.getByText('Unable to fetch balance. Please try again.')).toBeInTheDocument()
      })

      // Wallet connection should still show as connected
      expect(screen.getByText('Connected Account')).toBeInTheDocument()
    })
  })

  describe('Responsive Behavior', () => {
    it('should maintain functionality across component re-renders', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      const { rerender } = render(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
      })

      // Force re-render
      rerender(
        <TestWrapper>
          <DashboardTestComponent />
        </TestWrapper>
      )

      // All functionality should still work
      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
      })

      const chainButton = screen.getByRole('button', { name: /holesky/i })
      expect(chainButton).not.toBeDisabled()
    })
  })
})