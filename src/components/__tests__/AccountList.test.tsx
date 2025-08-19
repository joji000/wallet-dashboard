import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { AccountList } from '../AccountList'
import { useAccount } from 'wagmi'

// Mock wagmi hook
vi.mock('wagmi')

// Mock BalanceCard component
vi.mock('../BalanceCard', () => ({
  BalanceCard: ({ account }: { account: string }) => (
    <div data-testid={`balance-card-${account}`}>
      Balance Card for {account}
    </div>
  )
}))

const mockUseAccount = vi.mocked(useAccount)

describe('AccountList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should show connect wallet message when not connected', () => {
    mockUseAccount.mockReturnValue({
      addresses: undefined,
      isConnected: false,
      address: undefined,
      chain: undefined,
      chainId: undefined,
      connector: undefined,
      isConnecting: false,
      isDisconnected: true,
      isReconnecting: false,
      status: 'disconnected',
    })

    render(<AccountList />)
    
    expect(screen.getByText('Connect your wallet to view account balances.')).toBeInTheDocument()
  })

  it('should show no accounts message when connected but no addresses', () => {
    mockUseAccount.mockReturnValue({
      addresses: [],
      isConnected: true,
      address: undefined,
      chain: undefined,
      chainId: undefined,
      connector: undefined,
      isConnecting: false,
      isDisconnected: false,
      isReconnecting: false,
      status: 'connected',
    })

    render(<AccountList />)
    
    expect(screen.getByText('No accounts found. Please check your wallet connection and ensure MetaMask is unlocked.')).toBeInTheDocument()
  })

  it('should render balance cards for connected accounts', () => {
    const mockAddresses = [
      '0x1234567890123456789012345678901234567890',
      '0x0987654321098765432109876543210987654321'
    ] as const

    mockUseAccount.mockReturnValue({
      addresses: mockAddresses,
      isConnected: true,
      address: mockAddresses[0],
      chain: undefined,
      chainId: undefined,
      connector: undefined,
      isConnecting: false,
      isDisconnected: false,
      isReconnecting: false,
      status: 'connected',
    })

    render(<AccountList />)
    
    expect(screen.getByText('Connected Accounts')).toBeInTheDocument()
    expect(screen.getByText('2 accounts connected')).toBeInTheDocument()
    
    // Check that BalanceCard components are rendered for each address
    expect(screen.getByTestId(`balance-card-${mockAddresses[0]}`)).toBeInTheDocument()
    expect(screen.getByTestId(`balance-card-${mockAddresses[1]}`)).toBeInTheDocument()
  })

  it('should show singular account text for single account', () => {
    const mockAddresses = ['0x1234567890123456789012345678901234567890'] as const

    mockUseAccount.mockReturnValue({
      addresses: mockAddresses,
      isConnected: true,
      address: mockAddresses[0],
      chain: undefined,
      chainId: undefined,
      connector: undefined,
      isConnecting: false,
      isDisconnected: false,
      isReconnecting: false,
      status: 'connected',
    })

    render(<AccountList />)
    
    expect(screen.getByText('1 account connected')).toBeInTheDocument()
  })

  it('should apply custom className when provided', () => {
    mockUseAccount.mockReturnValue({
      addresses: undefined,
      isConnected: false,
      address: undefined,
      chain: undefined,
      chainId: undefined,
      connector: undefined,
      isConnecting: false,
      isDisconnected: true,
      isReconnecting: false,
      status: 'disconnected',
    })

    const { container } = render(<AccountList className="custom-class" />)
    
    expect(container.firstChild).toHaveClass('custom-class')
  })
})