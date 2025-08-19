import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { BalanceCard } from '../BalanceCard'
import { useBalances } from '@/hooks/useBalances'
import { useTokenBalances } from '@/hooks/useTokenBalances'

// Mock the hooks
vi.mock('@/hooks/useBalances')
vi.mock('@/hooks/useTokenBalances')

const mockUseBalances = vi.mocked(useBalances)
const mockUseTokenBalances = vi.mocked(useTokenBalances)

const mockAddress = '0x1234567890123456789012345678901234567890' as const

describe('BalanceCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render account address in formatted form', () => {
    mockUseBalances.mockReturnValue({
      balances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    // Should show formatted address (first 6 + last 4 characters)
    expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
  })

  it('should display native balance when available', () => {
    mockUseBalances.mockReturnValue({
      balances: {
        [mockAddress]: {
          value: BigInt('1000000000000000000'), // 1 ETH in wei
          formatted: '1.0',
          symbol: 'ETH',
          isLoading: false,
          error: null,
        }
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: { [mockAddress]: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('Native Balance')).toBeInTheDocument()
    expect(screen.getByText('ETH')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('should display token balances when available', () => {
    mockUseBalances.mockReturnValue({
      balances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {
        [mockAddress]: [
          {
            address: '0xTokenAddress1',
            symbol: 'DAI',
            decimals: 18,
            value: BigInt('5000000000000000000'), // 5 DAI
            formatted: '5.0',
            isLoading: false,
            error: null,
          },
          {
            address: '0xTokenAddress2',
            symbol: 'USDC',
            decimals: 6,
            value: BigInt('10000000'), // 10 USDC
            formatted: '10.0',
            isLoading: false,
            error: null,
          }
        ]
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('Token Balances')).toBeInTheDocument()
    expect(screen.getByText('DAI')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('USDC')).toBeInTheDocument()
    expect(screen.getByText('10')).toBeInTheDocument()
  })

  it('should show loading state for native balance', () => {
    mockUseBalances.mockReturnValue({
      balances: {
        [mockAddress]: {
          value: BigInt(0),
          formatted: '0',
          symbol: 'ETH',
          isLoading: true,
          error: null,
        }
      },
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('Loading balance...')).toBeInTheDocument()
  })

  it('should show loading state for token balances', () => {
    mockUseBalances.mockReturnValue({
      balances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {},
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('Loading tokens...')).toBeInTheDocument()
  })

  it('should display error message for native balance', () => {
    mockUseBalances.mockReturnValue({
      balances: {
        [mockAddress]: {
          value: BigInt(0),
          formatted: '0',
          symbol: 'ETH',
          isLoading: false,
          error: 'Unable to fetch balance',
        }
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('Unable to fetch balance')).toBeInTheDocument()
  })

  it('should display error for token balances', () => {
    mockUseBalances.mockReturnValue({
      balances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {
        [mockAddress]: [
          {
            address: '0xTokenAddress1',
            symbol: 'DAI',
            decimals: 18,
            value: BigInt(0),
            formatted: '0',
            isLoading: false,
            error: 'Unable to fetch token balance',
          }
        ]
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('DAI')).toBeInTheDocument()
    expect(screen.getByText('Error')).toBeInTheDocument()
  })

  it('should call refetch functions when refresh button is clicked', async () => {
    const mockRefetchNative = vi.fn()
    const mockRefetchTokens = vi.fn()
    
    mockUseBalances.mockReturnValue({
      balances: {},
      isLoading: false,
      error: null,
      refetch: mockRefetchNative,
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {},
      isLoading: false,
      error: null,
      refetch: mockRefetchTokens,
    })

    render(<BalanceCard account={mockAddress} />)
    
    const refreshButton = screen.getByText('Refresh All')
    fireEvent.click(refreshButton)
    
    await waitFor(() => {
      expect(mockRefetchNative).toHaveBeenCalled()
      expect(mockRefetchTokens).toHaveBeenCalled()
    })
  })

  it('should show no tokens message when no tokens are configured', () => {
    mockUseBalances.mockReturnValue({
      balances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: { [mockAddress]: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('No tokens configured for this chain')).toBeInTheDocument()
  })

  it('should show error alert when there are balance errors', () => {
    mockUseBalances.mockReturnValue({
      balances: {
        [mockAddress]: {
          value: BigInt(0),
          formatted: '0',
          symbol: 'ETH',
          isLoading: false,
          error: 'Network error',
        }
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })
    
    mockUseTokenBalances.mockReturnValue({
      tokenBalances: {},
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<BalanceCard account={mockAddress} />)
    
    expect(screen.getByText('Some balances could not be loaded. Check your network connection and try again.')).toBeInTheDocument()
  })
})