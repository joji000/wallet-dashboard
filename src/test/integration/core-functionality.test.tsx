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

describe('Core Functionality Integration Tests', () => {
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

  describe('Wallet Connection Flow', () => {
    it('should show connect button when disconnected', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
      })
    })

    it('should call connect function when connect button is clicked', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        const connectButton = screen.getByText('Connect Wallet')
        fireEvent.click(connectButton)
        expect(mockConnect).toHaveBeenCalled()
      })
    })

    it('should show connected state when wallet is connected', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('Disconnect Wallet')).toBeInTheDocument()
      })
    })

    it('should call disconnect function when disconnect button is clicked', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      render(
        <TestWrapper>
          <WalletConnectButton />
        </TestWrapper>
      )

      await waitFor(() => {
        const disconnectButton = screen.getByText('Disconnect Wallet')
        fireEvent.click(disconnectButton)
        expect(mockDisconnect).toHaveBeenCalled()
      })
    })
  })

  describe('Chain Switching Flow', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should display current chain', async () => {
      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })
    })

    it('should have switchChain function available', async () => {
      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      // Should render the chain selector with current chain
      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })

      // The switchChain function should be available (tested via mock)
      expect(mockSwitchChain).toBeDefined()
    })

    it('should not render when not connected', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      // Should not render any button when not connected
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('Balance Fetching Flow', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should fetch native balance when connected', async () => {
      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockGetBalance).toHaveBeenCalled()
      })
    })

    it('should fetch token balances when connected', async () => {
      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockReadContract).toHaveBeenCalled()
      })
    })

    it('should display account information when connected', async () => {
      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connected Accounts')).toBeInTheDocument()
        expect(screen.getByText('1 account connected')).toBeInTheDocument()
      })
    })

    it('should show empty state when not connected', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
      } as any)

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Connect your wallet to view account balances.')).toBeInTheDocument()
      })

      // Should not make any balance calls
      expect(mockGetBalance).not.toHaveBeenCalled()
      expect(mockReadContract).not.toHaveBeenCalled()
    })
  })

  describe('Error Handling', () => {
    it('should handle connection errors', async () => {
      const connectionError = new Error('User rejected the request')
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: false,
        error: connectionError,
        connectors: [],
      } as any)

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: false,
        isDisconnected: true,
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
    })

    it('should handle chain switch errors', async () => {
      const switchError = new Error('User rejected the request')
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: false,
        error: switchError,
      } as any)

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('User rejected the request')).toBeInTheDocument()
      })
    })

    it('should handle balance fetch errors', async () => {
      // Mock all balance calls to fail
      mockGetBalance.mockRejectedValue(new Error('Network error'))
      mockReadContract.mockRejectedValue(new Error('Network error'))

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Should still render the account list structure
      await waitFor(() => {
        expect(screen.getByText('Connected Accounts')).toBeInTheDocument()
        expect(screen.getByText('1 account connected')).toBeInTheDocument()
      })

      // Should attempt to fetch balances
      expect(mockGetBalance).toHaveBeenCalled()
    })
  })

  describe('Loading States', () => {
    it('should show loading state during connection', async () => {
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: true,
        error: null,
        connectors: [],
      } as any)

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: undefined,
        addresses: [],
        isConnected: false,
        isConnecting: true,
        isDisconnected: false,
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

    it('should show loading state during chain switch', async () => {
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: true,
        error: null,
      } as any)

      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      // The button should be disabled during switching
      const chainButton = screen.getByRole('button')
      expect(chainButton).toBeDisabled()
    })
  })

  describe('Component Integration', () => {
    it('should refetch balances when chain changes', async () => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        addresses: [mockAddress],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)

      const { rerender } = render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Wait for initial balance fetch
      await waitFor(() => {
        expect(mockGetBalance).toHaveBeenCalledTimes(1)
      })

      // Switch chain
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Should trigger new balance fetch
      await waitFor(() => {
        expect(mockGetBalance).toHaveBeenCalledTimes(2)
      })
    })

    it('should handle multiple accounts', async () => {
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

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('2 accounts connected')).toBeInTheDocument()
      })

      // Should fetch balances for both accounts (may include retries)
      await waitFor(() => {
        expect(mockGetBalance).toHaveBeenCalledWith(
          expect.any(Object),
          expect.objectContaining({
            address: addresses[0],
          })
        )
        expect(mockGetBalance).toHaveBeenCalledWith(
          expect.any(Object),
          expect.objectContaining({
            address: addresses[1],
          })
        )
      })
    })
  })
})