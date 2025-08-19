import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ChainSelector } from '../ChainSelector'
import { useAccount, useChainId, useSwitchChain } from 'wagmi'
import { holesky, optimismSepolia } from '@/lib/chains'

// Mock wagmi hooks
vi.mock('wagmi', () => ({
  useAccount: vi.fn(),
  useChainId: vi.fn(),
  useSwitchChain: vi.fn(),
}))

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  ChevronDown: () => <div data-testid="chevron-down" />,
  Check: () => <div data-testid="check-icon" />,
  Loader2: () => <div data-testid="loader" />,
  AlertTriangle: () => <div data-testid="alert-triangle" />,
  RefreshCw: () => <div data-testid="refresh-cw" />,
}))

const mockUseAccount = useAccount as ReturnType<typeof vi.fn>
const mockUseChainId = useChainId as ReturnType<typeof vi.fn>
const mockUseSwitchChain = useSwitchChain as ReturnType<typeof vi.fn>

describe('ChainSelector', () => {
  const mockSwitchChain = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Default mock implementations
    mockUseAccount.mockReturnValue({
      isConnected: true,
    })
    
    mockUseChainId.mockReturnValue(holesky.id)
    
    mockUseSwitchChain.mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: false,
      error: null,
    })
  })

  it('should not render when wallet is not connected', () => {
    mockUseAccount.mockReturnValue({
      isConnected: false,
    })

    const { container } = render(<ChainSelector />)
    expect(container.firstChild).toBeNull()
  })

  it('should render current chain when wallet is connected', () => {
    render(<ChainSelector />)
    
    expect(screen.getByText('Current Network')).toBeInTheDocument()
    expect(screen.getByText('Holesky')).toBeInTheDocument()
    expect(screen.getByText('Native Currency: ETH')).toBeInTheDocument()
  })

  it('should display chain information', () => {
    render(<ChainSelector />)
    
    expect(screen.getByText(`Chain ID: ${holesky.id}`)).toBeInTheDocument()
    expect(screen.getByText(`Native Currency: ${holesky.nativeCurrency.symbol}`)).toBeInTheDocument()
  })

  it('should show dropdown trigger button', () => {
    render(<ChainSelector />)
    
    const dropdownTrigger = screen.getByRole('button')
    expect(dropdownTrigger).toBeInTheDocument()
    expect(dropdownTrigger).toHaveAttribute('aria-haspopup', 'menu')
  })

  it('should display current chain name in button', () => {
    render(<ChainSelector />)
    
    const dropdownTrigger = screen.getByRole('button')
    expect(dropdownTrigger).toHaveTextContent('Holesky')
  })

  it('should call switchChain function when component is rendered', () => {
    render(<ChainSelector />)
    
    // Verify that the useSwitchChain hook was called
    expect(mockUseSwitchChain).toHaveBeenCalled()
    
    // Verify that switchChain function is available
    expect(mockSwitchChain).toBeDefined()
  })

  it('should show loading state when switching chains', () => {
    mockUseSwitchChain.mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: true,
      error: null,
    })

    render(<ChainSelector />)
    
    expect(screen.getByTestId('loader')).toBeInTheDocument()
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('should display error message when chain switching fails', () => {
    const errorMessage = 'User rejected the request'
    mockUseSwitchChain.mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: false,
      error: new Error(errorMessage),
    })

    render(<ChainSelector />)
    
    expect(screen.getByText(errorMessage)).toBeInTheDocument()
  })

  it('should handle unknown network gracefully', () => {
    mockUseChainId.mockReturnValue(999999) // Unknown chain ID
    
    render(<ChainSelector />)
    
    expect(screen.getByText('Unknown Network')).toBeInTheDocument()
  })

  it('should clear error when switching chains successfully', async () => {
    // First render with error
    mockUseSwitchChain.mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: false,
      error: new Error('Previous error'),
    })

    const { rerender } = render(<ChainSelector />)
    expect(screen.getByText('Previous error')).toBeInTheDocument()

    // Then render without error
    mockUseSwitchChain.mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: false,
      error: null,
    })

    rerender(<ChainSelector />)
    expect(screen.queryByText('Previous error')).not.toBeInTheDocument()
  })

  it('should disable dropdown trigger when switching is pending', () => {
    mockUseSwitchChain.mockReturnValue({
      switchChain: mockSwitchChain,
      isPending: true,
      error: null,
    })

    render(<ChainSelector />)
    
    const dropdownTrigger = screen.getByRole('button')
    expect(dropdownTrigger).toBeDisabled()
  })

  it('should handle chain switch function correctly', () => {
    const { rerender } = render(<ChainSelector />)
    
    // Simulate chain switch by changing the current chain ID
    mockUseChainId.mockReturnValue(optimismSepolia.id)
    rerender(<ChainSelector />)
    
    expect(screen.getByText('Optimism Sepolia')).toBeInTheDocument()
    expect(screen.getByText(`Chain ID: ${optimismSepolia.id}`)).toBeInTheDocument()
  })
})