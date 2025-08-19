import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import { useBalances } from '../useBalances'
import { useAccount, useChainId } from 'wagmi'
import { getBalance } from 'viem/actions'
import { createPublicClient } from 'viem'

// Mock wagmi hooks
vi.mock('wagmi', () => ({
  useAccount: vi.fn(),
  useChainId: vi.fn(),
}))

// Mock viem functions
vi.mock('viem/actions', () => ({
  getBalance: vi.fn(),
}))

vi.mock('viem', async () => {
  const actual = await vi.importActual('viem')
  return {
    ...actual,
    createPublicClient: vi.fn(),
    formatEther: vi.fn((value: bigint) => (Number(value) / 1e18).toString()),
  }
})

// Mock chains
vi.mock('@/lib/chains', () => ({
  holesky: {
    id: 17000,
    nativeCurrency: { symbol: 'ETH' },
  },
  optimismSepolia: {
    id: 11155420,
    nativeCurrency: { symbol: 'ETH' },
  },
}))

const mockUseAccount = useAccount as Mock
const mockUseChainId = useChainId as Mock
const mockGetBalance = getBalance as Mock
const mockCreatePublicClient = createPublicClient as Mock

describe('useBalances', () => {
  const mockAddress1 = '0x1234567890123456789012345678901234567890' as const
  const mockAddress2 = '0x0987654321098765432109876543210987654321' as const

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default mocks
    mockCreatePublicClient.mockReturnValue({})
    mockUseChainId.mockReturnValue(17000) // Holesky
  })

  it('should return empty balances when no addresses are connected', () => {
    mockUseAccount.mockReturnValue({ addresses: [] })

    const { result } = renderHook(() => useBalances())

    expect(result.current.balances).toEqual({})
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBe(null)
  })

  it('should fetch balances for connected addresses', async () => {
    mockUseAccount.mockReturnValue({ 
      addresses: [mockAddress1, mockAddress2] 
    })
    
    mockGetBalance.mockResolvedValueOnce(BigInt('1000000000000000000')) // 1 ETH
    mockGetBalance.mockResolvedValueOnce(BigInt('2500000000000000000')) // 2.5 ETH

    const { result } = renderHook(() => useBalances())

    // Initially loading
    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.balances[mockAddress1]).toEqual(
      expect.objectContaining({
        value: BigInt('1000000000000000000'),
        formatted: '1',
        symbol: 'ETH',
        isLoading: false,
        error: null,
        lastUpdated: expect.any(Number),
        retryCount: 0,
      })
    )

    expect(result.current.balances[mockAddress2]).toEqual(
      expect.objectContaining({
        value: BigInt('2500000000000000000'),
        formatted: '2.5',
        symbol: 'ETH',
        isLoading: false,
        error: null,
        lastUpdated: expect.any(Number),
        retryCount: 0,
      })
    )

    expect(result.current.error).toBe(null)
  })

  it('should handle individual address balance fetch errors', async () => {
    // Clear cache explicitly for this test
    const { balanceCache } = await import('@/lib/cache')
    balanceCache.clearAll()
    
    mockUseAccount.mockReturnValue({ 
      addresses: [mockAddress1, mockAddress2] 
    })
    
    mockGetBalance
      .mockResolvedValueOnce(BigInt('1000000000000000000')) // 1 ETH for first address
      .mockRejectedValueOnce(new Error('Network error')) // Error for second address
      .mockRejectedValueOnce(new Error('Network error')) // Retry 1
      .mockRejectedValueOnce(new Error('Network error')) // Retry 2

    const { result } = renderHook(() => useBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    }, { timeout: 10000 })

    expect(result.current.balances[mockAddress1]).toEqual(
      expect.objectContaining({
        value: BigInt('1000000000000000000'),
        formatted: '1',
        symbol: 'ETH',
        isLoading: false,
        error: null,
        lastUpdated: expect.any(Number),
        retryCount: 0,
      })
    )

    expect(result.current.balances[mockAddress2]).toEqual(
      expect.objectContaining({
        value: BigInt(0),
        formatted: '0',
        symbol: 'ETH',
        isLoading: false,
        error: 'Unable to fetch balance. Please try again.',
        lastUpdated: expect.any(Number),
        retryCount: expect.any(Number),
      })
    )

    expect(result.current.error).toBe(null)
  })

  it('should handle complete fetch failure', async () => {
    mockUseAccount.mockReturnValue({ 
      addresses: [mockAddress1] 
    })
    
    mockCreatePublicClient.mockImplementation(() => {
      throw new Error('Failed to create client')
    })

    const { result } = renderHook(() => useBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.error).toBe('Unable to fetch balance. Please try again.')
    expect(result.current.balances[mockAddress1]).toEqual(
      expect.objectContaining({
        value: BigInt(0),
        formatted: '0',
        symbol: 'ETH',
        isLoading: false,
        error: 'Unable to fetch balance. Please try again.',
        lastUpdated: expect.any(Number),
        retryCount: 1,
      })
    )
  })

  it('should refetch balances when chain changes', async () => {
    // Clear cache explicitly for this test
    const { balanceCache } = await import('@/lib/cache')
    balanceCache.clearAll()
    
    mockUseAccount.mockReturnValue({ 
      addresses: [mockAddress1] 
    })
    
    mockGetBalance.mockResolvedValue(BigInt('1000000000000000000'))

    const { result, rerender } = renderHook(() => useBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(mockGetBalance).toHaveBeenCalledTimes(1)

    // Change chain
    mockUseChainId.mockReturnValue(11155420) // Optimism Sepolia
    rerender()

    await waitFor(() => {
      expect(mockGetBalance).toHaveBeenCalledTimes(2)
    })
  })

  it('should provide refetch function', async () => {
    // Clear cache explicitly for this test
    const { balanceCache } = await import('@/lib/cache')
    balanceCache.clearAll()
    
    mockUseAccount.mockReturnValue({ 
      addresses: [mockAddress1] 
    })
    
    mockGetBalance.mockResolvedValue(BigInt('1000000000000000000'))

    const { result } = renderHook(() => useBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(mockGetBalance).toHaveBeenCalledTimes(1)

    // Call refetch
    await result.current.refetch()

    expect(mockGetBalance).toHaveBeenCalledTimes(2)
  })

  it('should use correct chain configuration for Optimism Sepolia', async () => {
    mockUseAccount.mockReturnValue({ 
      addresses: [mockAddress1] 
    })
    mockUseChainId.mockReturnValue(11155420) // Optimism Sepolia
    
    mockGetBalance.mockResolvedValue(BigInt('1000000000000000000'))

    const { result } = renderHook(() => useBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.balances[mockAddress1].symbol).toBe('ETH')
  })
})