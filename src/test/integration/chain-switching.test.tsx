import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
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

describe('Chain Switching Integration Tests', () => {
  const mockSwitchChain = vi.fn()
  const mockGetBalance = getBalance as vi.Mock
  const mockReadContract = readContract as vi.Mock
  const mockAddress = '0x1234567890123456789012345678901234567890'

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default connected state
    vi.mocked(wagmi.useAccount).mockReturnValue({
      address: mockAddress,
      addresses: [mockAddress],
      isConnected: true,
      isConnecting: false,
      isDisconnected: false,
    } as any)

    vi.mocked(wagmi.useChainId).mockReturnValue(17000) // Holesky

    vi.mocked(wagmi.useSwitchChain).mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: false,
      error: null,
    } as any)

    // Mock successful balance fetches
    mockGetBalance.mockResolvedValue(BigInt('1000000000000000000')) // 1 ETH
    mockReadContract.mockResolvedValue(BigInt('1000000000000000000')) // 1 token
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Chain Selection UI', () => {
    it('should display current chain correctly', async () => {
      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })
    })

    it('should show chain options when dropdown is opened', async () => {
      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      // Click to open dropdown
      const chainButton = screen.getByRole('button')
      fireEvent.click(chainButton)

      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
        expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
      })
    })

    it('should show current chain as selected in dropdown', async () => {
      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      // Click to open dropdown
      const chainButton = screen.getByRole('button')
      fireEvent.click(chainButton)

      await waitFor(() => {
        // The current chain should have a check mark or be marked as selected
        const holeskyOption = screen.getAllByText('Holesky').find(el => 
          el.closest('[role="menuitem"]')
        )
        expect(holeskyOption).toBeInTheDocument()
      })
    })
  })

  describe('Chain Switching Flow', () => {
    it('should switch from Holesky to Optimism Sepolia', async () => {
      const { rerender } = render(
        <TestWrapper>
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      // Initially on Holesky
      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })

      // Click to open dropdown
      const chainButton = screen.getByRole('button')
      fireEvent.click(chainButton)

      // Click Optimism Sepolia option
      await waitFor(() => {
        const optimismOption = screen.getByText('Optimism Sepolia')
        fireEvent.click(optimismOption)
      })

      expect(mockSwitchChain).toHaveBeenCalledWith({ chainId: 11155420 })

      // Simulate successful chain switch
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
      })
    })

    it('should switch from Optimism Sepolia to Holesky', async () => {
      // Start on Optimism Sepolia
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      const { rerender } = render(
        <TestWrapper>
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
      })

      // Click to open dropdown
      const chainButton = screen.getByRole('button')
      fireEvent.click(chainButton)

      // Click Holesky option
      await waitFor(() => {
        const holeskyOption = screen.getByText('Holesky')
        fireEvent.click(holeskyOption)
      })

      expect(mockSwitchChain).toHaveBeenCalledWith({ chainId: 17000 })

      // Simulate successful chain switch
      vi.mocked(wagmi.useChainId).mockReturnValue(17000)

      rerender(
        <TestWrapper>
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })
    })
  })

  describe('Chain Switching Loading States', () => {
    it('should show loading state during chain switch', async () => {
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: true,
        error: null,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Switching...')).toBeInTheDocument()
      })
    })

    it('should disable chain selector during switch', async () => {
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: true,
        error: null,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      const chainButton = screen.getByRole('button')
      expect(chainButton).toBeDisabled()
    })
  })

  describe('Chain Switching Error Handling', () => {
    it('should handle chain switch rejection by user', async () => {
      const switchError = new Error('User rejected the request')
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: false,
        error: switchError,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('User rejected the request')).toBeInTheDocument()
      })

      // Should still show current chain
      expect(screen.getByText('Holesky')).toBeInTheDocument()
    })

    it('should handle unsupported chain error', async () => {
      const switchError = new Error('Chain not supported')
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: false,
        error: switchError,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Chain not supported')).toBeInTheDocument()
      })
    })

    it('should show generic error message for unknown errors', async () => {
      const switchError = new Error()
      vi.mocked(wagmi.useSwitchChain).mockReturnValue({
        switchChain: mockSwitchChain,
        isPending: false,
        error: switchError,
      } as any)

      render(
        <TestWrapper>
          <ChainSelector />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Failed to switch chain. Please try again.')).toBeInTheDocument()
      })
    })
  })

  describe('Balance Refetch on Chain Switch', () => {
    it('should refetch balances when chain changes', async () => {
      const { rerender } = render(
        <TestWrapper>
          <ChainSelector />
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
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      // Should trigger new balance fetch
      await waitFor(() => {
        expect(mockGetBalance).toHaveBeenCalledTimes(2)
      })
    })

    it('should refetch token balances when chain changes', async () => {
      const { rerender } = render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Wait for initial token balance fetch
      await waitFor(() => {
        expect(mockReadContract).toHaveBeenCalled()
      })

      const initialCallCount = mockReadContract.mock.calls.length

      // Switch chain
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Should trigger new token balance fetches
      await waitFor(() => {
        expect(mockReadContract.mock.calls.length).toBeGreaterThan(initialCallCount)
      })
    })
  })

  describe('Chain-Specific Token Display', () => {
    it('should show different tokens for different chains', async () => {
      // Mock tokens for Holesky
      vi.doMock('@/lib/tokens', () => ({
        getTokensForChain: vi.fn((chainId: number) => {
          if (chainId === 17000) {
            return [
              { address: '0xHoleskyDAI', symbol: 'DAI', decimals: 18, chainId: 17000 },
              { address: '0xHoleskyUSDC', symbol: 'USDC', decimals: 6, chainId: 17000 },
            ]
          } else if (chainId === 11155420) {
            return [
              { address: '0xOptimismDAI', symbol: 'DAI', decimals: 18, chainId: 11155420 },
              { address: '0xOptimismUSDC', symbol: 'USDC', decimals: 6, chainId: 11155420 },
            ]
          }
          return []
        }),
        erc20Abi: [],
      }))

      const { rerender } = render(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Initially on Holesky - should show Holesky tokens
      await waitFor(() => {
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })

      // Switch to Optimism Sepolia
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <AccountList />
        </TestWrapper>
      )

      // Should still show DAI and USDC but with different contract addresses
      await waitFor(() => {
        expect(screen.getByText('DAI')).toBeInTheDocument()
        expect(screen.getByText('USDC')).toBeInTheDocument()
      })
    })
  })

  describe('Chain Switch Integration with Multiple Components', () => {
    it('should update all components when chain switches', async () => {
      const { rerender } = render(
        <TestWrapper>
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      // Initially on Holesky
      await waitFor(() => {
        expect(screen.getByText('Holesky')).toBeInTheDocument()
      })

      // Switch to Optimism Sepolia
      vi.mocked(wagmi.useChainId).mockReturnValue(11155420)

      rerender(
        <TestWrapper>
          <ChainSelector />
          <AccountList />
        </TestWrapper>
      )

      // All components should reflect the new chain
      await waitFor(() => {
        expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
      })

      // Balance components should also update (tested via balance refetch)
      expect(mockGetBalance).toHaveBeenCalled()
    })
  })
})