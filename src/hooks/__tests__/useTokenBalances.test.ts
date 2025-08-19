import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import { useAccount, useChainId } from 'wagmi'
import { readContract } from 'viem/actions'
import { createPublicClient } from 'viem'
import { useTokenBalances } from '../useTokenBalances'
import { getTokensForChain } from '@/lib/tokens'

// Mock wagmi hooks
vi.mock('wagmi', () => ({
  useAccount: vi.fn(),
  useChainId: vi.fn(),
}))

// Mock viem functions
vi.mock('viem/actions', () => ({
  readContract: vi.fn(),
}))

vi.mock('viem', () => ({
  createPublicClient: vi.fn(),
  http: vi.fn(),
  formatUnits: vi.fn((value: bigint, decimals: number) => {
    if (value === undefined || value === null) return 'NaN'
    // Simple mock implementation
    const divisor = BigInt(10 ** decimals)
    return (Number(value) / Number(divisor)).toString()
  }),
}))

// Mock token configurations
vi.mock('@/lib/tokens', () => ({
  getTokensForChain: vi.fn(),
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

// Mock chain configurations
vi.mock('@/lib/chains', () => ({
  holesky: {
    id: 17000,
    name: 'Holesky',
    nativeCurrency: { symbol: 'ETH', decimals: 18 },
  },
  optimismSepolia: {
    id: 11155420,
    name: 'Optimism Sepolia',
    nativeCurrency: { symbol: 'ETH', decimals: 18 },
  },
}))

const mockUseAccount = useAccount as Mock
const mockUseChainId = useChainId as Mock
const mockReadContract = readContract as Mock
const mockCreatePublicClient = createPublicClient as Mock
const mockGetTokensForChain = getTokensForChain as Mock

describe('useTokenBalances', () => {
  const mockAddress1 = '0x1234567890123456789012345678901234567890' as const
  const mockAddress2 = '0x0987654321098765432109876543210987654321' as const
  
  const mockTokens = [
    {
      address: '0xTokenDAI' as const,
      symbol: 'DAI',
      decimals: 18,
      chainId: 17000,
      name: 'Dai Stablecoin',
    },
    {
      address: '0xTokenUSDC' as const,
      symbol: 'USDC',
      decimals: 6,
      chainId: 17000,
      name: 'USD Coin',
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default mock implementations
    mockCreatePublicClient.mockReturnValue({})
    mockUseChainId.mockReturnValue(17000) // Holesky
    mockGetTokensForChain.mockReturnValue(mockTokens)
    mockUseAccount.mockReturnValue({ addresses: [] })
  })

  it('should return empty balances when no addresses are connected', async () => {
    mockUseAccount.mockReturnValue({ addresses: [] })

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.tokenBalances).toEqual({})
    expect(result.current.error).toBeNull()
  })

  it('should return empty balances when no tokens are configured for chain', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    mockGetTokensForChain.mockReturnValue([])

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.tokenBalances).toEqual({
      [mockAddress1]: []
    })
    expect(result.current.error).toBeNull()
  })

  it('should fetch token balances successfully for single address', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    
    // Mock successful balance calls
    mockReadContract
      .mockResolvedValueOnce(BigInt('1000000000000000000')) // 1 DAI (18 decimals)
      .mockResolvedValueOnce(BigInt('500000000')) // 500 USDC (6 decimals)

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.tokenBalances[mockAddress1]).toHaveLength(2)
    expect(result.current.tokenBalances[mockAddress1][0]).toEqual(
      expect.objectContaining({
        address: '0xTokenDAI',
        symbol: 'DAI',
        decimals: 18,
        value: BigInt('1000000000000000000'),
        formatted: '1',
        isLoading: false,
        error: null,
        lastUpdated: expect.any(Number),
        retryCount: 0,
      })
    )
    expect(result.current.tokenBalances[mockAddress1][1]).toEqual(
      expect.objectContaining({
        address: '0xTokenUSDC',
        symbol: 'USDC',
        decimals: 6,
        value: BigInt('500000000'),
        formatted: '500',
        isLoading: false,
        error: null,
        lastUpdated: expect.any(Number),
        retryCount: 0,
      })
    )
    expect(result.current.error).toBeNull()
  })

  it('should fetch token balances for multiple addresses', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1, mockAddress2] })
    
    // Mock balance calls for both addresses and both tokens
    mockReadContract
      .mockResolvedValueOnce(BigInt('1000000000000000000')) // Address1 DAI
      .mockResolvedValueOnce(BigInt('500000000')) // Address1 USDC
      .mockResolvedValueOnce(BigInt('2000000000000000000')) // Address2 DAI
      .mockResolvedValueOnce(BigInt('1000000000')) // Address2 USDC

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.tokenBalances[mockAddress1]).toHaveLength(2)
    expect(result.current.tokenBalances[mockAddress2]).toHaveLength(2)
    expect(result.current.tokenBalances[mockAddress1][0].formatted).toBe('1')
    expect(result.current.tokenBalances[mockAddress2][0].formatted).toBe('2')
    expect(result.current.error).toBeNull()
  })

  it('should handle individual token balance fetch errors gracefully', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    
    // Mock one successful call and one error
    mockReadContract
      .mockResolvedValueOnce(BigInt('1000000000000000000')) // DAI success
      .mockRejectedValueOnce(new Error('Contract call failed')) // USDC error

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.tokenBalances[mockAddress1]).toHaveLength(2)
    expect(result.current.tokenBalances[mockAddress1][0]).toEqual(
      expect.objectContaining({
        address: '0xTokenDAI',
        symbol: 'DAI',
        decimals: 18,
        value: BigInt('1000000000000000000'),
        formatted: '1',
        isLoading: false,
        error: null,
        lastUpdated: expect.any(Number),
        retryCount: 0,
      })
    )
    expect(result.current.tokenBalances[mockAddress1][1]).toEqual(
      expect.objectContaining({
        address: '0xTokenUSDC',
        symbol: 'USDC',
        decimals: 6,
        value: BigInt('0'),
        formatted: '0',
        isLoading: false,
        error: 'Unable to fetch token balance. Please try again.',
        lastUpdated: expect.any(Number),
        retryCount: expect.any(Number),
      })
    )
    expect(result.current.error).toBeNull() // Overall error should be null
  })

  it('should handle complete fetch failure', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    mockCreatePublicClient.mockImplementation(() => {
      throw new Error('Failed to create client')
    })

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.error).toBe('Unable to fetch token balance. Please try again.')
    expect(result.current.tokenBalances[mockAddress1]).toHaveLength(2)
    expect(result.current.tokenBalances[mockAddress1][0].error).toBe('Unable to fetch token balance. Please try again.')
    expect(result.current.tokenBalances[mockAddress1][1].error).toBe('Unable to fetch token balance. Please try again.')
  })

  it('should refetch balances when addresses change', async () => {
    // Initially no addresses
    mockUseAccount.mockReturnValue({ addresses: [] })
    const { result, rerender } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
    expect(result.current.tokenBalances).toEqual({})

    // Add an address
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    mockReadContract.mockClear()
    mockReadContract
      .mockResolvedValueOnce(BigInt('1000000000000000000'))
      .mockResolvedValueOnce(BigInt('500000000'))
    
    rerender()

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
    expect(result.current.tokenBalances[mockAddress1]).toHaveLength(2)
  })

  it('should refetch balances when chain changes', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    
    const { result, rerender } = renderHook(() => useTokenBalances())

    // Initially on Holesky
    mockUseChainId.mockReturnValue(17000)
    mockReadContract
      .mockResolvedValueOnce(BigInt('1000000000000000000'))
      .mockResolvedValueOnce(BigInt('500000000'))
    
    rerender()

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    // Switch to Optimism Sepolia
    mockUseChainId.mockReturnValue(11155420)
    mockReadContract
      .mockResolvedValueOnce(BigInt('2000000000000000000'))
      .mockResolvedValueOnce(BigInt('1000000000'))
    
    rerender()

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })
    
    expect(mockGetTokensForChain).toHaveBeenCalledWith(11155420)
  })

  it('should provide refetch function that works correctly', async () => {
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    mockReadContract
      .mockResolvedValueOnce(BigInt('1000000000000000000'))
      .mockResolvedValueOnce(BigInt('500000000'))

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    // Clear previous calls and set up new mock responses
    mockReadContract.mockClear()
    mockReadContract
      .mockResolvedValueOnce(BigInt('2000000000000000000'))
      .mockResolvedValueOnce(BigInt('1000000000'))

    // Call refetch
    await result.current.refetch()

    expect(result.current.tokenBalances[mockAddress1][0].formatted).toBe('2')
    expect(result.current.tokenBalances[mockAddress1][1].formatted).toBe('1000')
  })

  it('should handle zero token balances correctly', async () => {
    // Reset all mocks completely
    vi.resetAllMocks()
    mockCreatePublicClient.mockReturnValue({})
    mockUseChainId.mockReturnValue(17000)
    mockGetTokensForChain.mockReturnValue(mockTokens)
    mockUseAccount.mockReturnValue({ addresses: [mockAddress1] })
    
    // Mock zero balances with fresh implementation
    mockReadContract.mockImplementation(() => Promise.resolve(BigInt('0')))

    const { result } = renderHook(() => useTokenBalances())

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.tokenBalances[mockAddress1]).toHaveLength(2)
    expect(result.current.tokenBalances[mockAddress1][0].value).toBe(BigInt('0'))
    expect(result.current.tokenBalances[mockAddress1][0].formatted).toBe('0')
    expect(result.current.tokenBalances[mockAddress1][1].value).toBe(BigInt('0'))
    expect(result.current.tokenBalances[mockAddress1][1].formatted).toBe('0')
  })
})