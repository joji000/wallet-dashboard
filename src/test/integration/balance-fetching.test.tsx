import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AccountList } from '@/components/AccountList'
import { BalanceCard } from '@/components/BalanceCard'
import { config } from '@/lib/wagmi-config'
import * as wagmi from 'wagmi'
import { getBalance, readContract } from 'viem/actions'

// Mock wagmi hooks
vi.mock('wagmi', async () => {
  const actual = await vi.importActual('wagmi')
  return {
    ...actual,
    useAccount: vi.fn(),
    useChainId: vi.fn(),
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
  erc20Abi: [
    {
      constant: true,
      inputs: [{ name: '_owner', type: 'address' }],
      name: 'balanceOf',
      outputs: [{ name: 'balance', type: 'uint256' }],
      type: 'function',
    },
  ],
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

describe('Balance Fetching Integration Tests', () => {
  const mockGetBalance = getBalance as vi.Mock
  const mockReadContract = readContract as vi.Mock
  const mockAddress1 = '0x1234567890123456789012345678901234567890'
  const mockAddress2 = '0x0987654321098765432109876543210987654321'

  beforeEach(() => {
    vi.clearAllMocks()
    
    vi.mocked(wagmi.useChainId).mockReturnValue(17000) // Holesky

    // Default successful balance responses
    mockGetBalance.mockResolvedValue(BigInt('1000000000000000000')) // 1 ETH
    mockReadContract.mockResolvedValue(BigInt('1000000000000000000')) // 1 token
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Single Account Balance Fetching', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress1,
        addresses: [mockAddress1],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should fetch and display native ETH balance', async () => {
      mockGetBalance.mockResolvedValue(BigInt('2500000000000000000')) // 2.5 ETH

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('2.5')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })

      expect(mockGetBalance).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          address: mockAddress1,
        })
      )
    })

    it('should fetch and display ERC20 token balances', async () => {
      mockReadContract
        .mockResolvedValueOnce(BigInt('1500000000000000000')) // 1.5 DAI
        .mockResolvedValueOnce(BigInt('2000000000')) // 2000 USDC

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('1.5')).toBeInTheDocument() // DAI balance
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('2000')).toBeInTheDocument() // USDC balance
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })

      expect(mockReadContract).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          address: '0xTokenDAI',
          functionName: 'balanceOf',
          args: [mockAddress1],
        })
      )

      expect(mockReadContract).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          address: '0xTokenUSDC',
          functionName: 'balanceOf',
          args: [mockAddress1],
        })
      )
    })

    it('should show loading states during balance fetch', async () => {
      // Create a promise that we can control
      let resolveBalance: (value: bigint) => void
      const balancePromise = new Promise<bigint>((resolve) => {
        resolveBalance = resolve
      })

      mockGetBalance.mockReturnValue(balancePromise)

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Should show loading state
      expect(screen.getByText('Loading...')).toBeInTheDocument()

      // Resolve the balance
      resolveBalance!(BigInt('1000000000000000000'))

      await waitFor(() => {
        expect(screen.getByText('1 ETH')).toBeInTheDocument()
      })
    })

    it('should handle zero balances correctly', async () => {
      mockGetBalance.mockResolvedValue(BigInt('0'))
      mockReadContract.mockResolvedValue(BigInt('0'))

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('0')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })
    })
  })

  describe('Multiple Account Balance Fetching', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress1,
        addresses: [mockAddress1, mockAddress2],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should fetch balances for all connected accounts', async () => {
      mockGetBalance
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // 1 ETH for address1
        .mockResolvedValueOnce(BigInt('2000000000000000000')) // 2 ETH for address2

      mockReadContract
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // 1 DAI for address1
        .mockResolvedValueOnce(BigInt('500000000')) // 500 USDC for address1
        .mockResolvedValueOnce(BigInt('2000000000000000000')) // 2 DAI for address2
        .mockResolvedValueOnce(BigInt('1000000000')) // 1000 USDC for address2

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
        expect(screen.getByText('0x0987...4321')).toBeInTheDocument()
      })

      // Check balances for both accounts
      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance for first account
        expect(screen.getByText('2')).toBeInTheDocument() // ETH balance for second account
        expect(screen.getByText('500')).toBeInTheDocument() // USDC balance
        expect(screen.getByText('1000')).toBeInTheDocument() // USDC balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })

      // Verify all balance calls were made
      expect(mockGetBalance).toHaveBeenCalledTimes(2)
      expect(mockReadContract).toHaveBeenCalledTimes(4) // 2 tokens × 2 addresses
    })

    it('should handle mixed success and failure for different accounts', async () => {
      mockGetBalance
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // Success for address1
        .mockRejectedValueOnce(new Error('Network error')) // Failure for address2

      mockReadContract
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // Success for address1 DAI
        .mockResolvedValueOnce(BigInt('500000000')) // Success for address1 USDC
        .mockRejectedValueOnce(new Error('Network error')) // Failure for address2 DAI
        .mockRejectedValueOnce(new Error('Network error')) // Failure for address2 USDC

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        // First account should show balances
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('500')).toBeInTheDocument() // USDC balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })

      await waitFor(() => {
        // Second account should show error messages
        const errorMessages = screen.getAllByText('Unable to fetch balance. Please try again.')
        expect(errorMessages.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Balance Error Handling', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress1,
        addresses: [mockAddress1],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should handle native balance fetch errors', async () => {
      mockGetBalance.mockRejectedValue(new Error('RPC Error'))

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Unable to fetch balance. Please try again.')).toBeInTheDocument()
      })
    })

    it('should handle token balance fetch errors', async () => {
      mockGetBalance.mockResolvedValue(BigInt('1000000000000000000')) // ETH success
      mockReadContract
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // DAI success
        .mockRejectedValueOnce(new Error('Contract error')) // USDC error

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('Unable to fetch token balance. Please try again.')).toBeInTheDocument()
      })
    })

    it('should provide retry functionality for failed balances', async () => {
      mockGetBalance.mockRejectedValueOnce(new Error('Network error'))

      render(
        <TestWrapper>
          <BalanceCard account={mockAddress1} />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Unable to fetch balance. Please try again.')).toBeInTheDocument()
        expect(screen.getByText('Retry Failed')).toBeInTheDocument()
      })

      // Mock successful retry
      mockGetBalance.mockResolvedValueOnce(BigInt('1000000000000000000'))

      // Click retry button
      const retryButton = screen.getByText('Retry Failed')
      fireEvent.click(retryButton)

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })

      // Should have called getBalance twice (initial + retry)
      expect(mockGetBalance).toHaveBeenCalledTimes(2)
    })
  })

  describe('Balance Refresh and Updates', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress1,
        addresses: [mockAddress1],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should refresh balances when refresh button is clicked', async () => {
      mockGetBalance
        .mockResolvedValueOnce(BigInt('1000000000000000000')) // Initial: 1 ETH
        .mockResolvedValueOnce(BigInt('2000000000000000000')) // After refresh: 2 ETH

      render(
        <TestWrapper>
          <BalanceCard account={mockAddress1} />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('1 ETH')).toBeInTheDocument()
      })

      // Click refresh button
      const refreshButton = screen.getByText('Refresh All')
      fireEvent.click(refreshButton)

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })

      expect(mockGetBalance).toHaveBeenCalledTimes(2)
    })

    it('should show loading state during refresh', async () => {
      mockGetBalance.mockResolvedValueOnce(BigInt('1000000000000000000'))

      render(
        <TestWrapper>
          <BalanceCard account={mockAddress1} />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })

      // Set up delayed response for refresh
      let resolveRefresh: (value: bigint) => void
      const refreshPromise = new Promise<bigint>((resolve) => {
        resolveRefresh = resolve
      })
      mockGetBalance.mockReturnValueOnce(refreshPromise)

      // Click refresh button
      const refreshButton = screen.getByText('Refresh All')
      fireEvent.click(refreshButton)

      // Should show loading state
      expect(screen.getByText('Refreshing...')).toBeInTheDocument()

      // Resolve refresh
      resolveRefresh!(BigInt('2000000000000000000'))

      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })
    })
  })

  describe('Balance Formatting', () => {
    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress1,
        addresses: [mockAddress1],
        isConnected: true,
        isConnecting: false,
        isDisconnected: false,
      } as any)
    })

    it('should format large ETH balances correctly', async () => {
      mockGetBalance.mockResolvedValue(BigInt('123456789012345678901')) // ~123.456 ETH

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('123456.7890')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })
    })

    it('should format small ETH balances correctly', async () => {
      mockGetBalance.mockResolvedValue(BigInt('1234567890123456')) // ~0.001234 ETH

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('0.0012')).toBeInTheDocument() // ETH balance
        expect(screen.getByText('ETH')).toBeInTheDocument()
      })
    })

    it('should format token balances with correct decimals', async () => {
      mockReadContract
        .mockResolvedValueOnce(BigInt('1234567890123456789')) // DAI (18 decimals)
        .mockResolvedValueOnce(BigInt('1234567890')) // USDC (6 decimals)

      render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('1.2346')).toBeInTheDocument() // DAI balance
        expect(screen.getByText('1234.57')).toBeInTheDocument() // USDC balance
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })
    })
  })

  describe('No Connected Accounts', () => {
    it('should show empty state when no accounts are connected', async () => {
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
})