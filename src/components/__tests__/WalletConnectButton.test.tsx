import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WalletConnectButton } from '../WalletConnectButton'
import * as wagmi from 'wagmi'

// Mock wagmi hooks
vi.mock('wagmi', () => ({
  useAccount: vi.fn(),
  useConnect: vi.fn(),
  useDisconnect: vi.fn(),
}))

// Mock wagmi connectors
vi.mock('wagmi/connectors', () => ({
  metaMask: vi.fn(() => ({ id: 'metaMask', name: 'MetaMask' })),
}))

describe('WalletConnectButton', () => {
  const mockConnect = vi.fn()
  const mockDisconnect = vi.fn()

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks()
    
    // Default mock implementations
    vi.mocked(wagmi.useAccount).mockReturnValue({
      address: undefined,
      isConnected: false,
    } as any)
    
    vi.mocked(wagmi.useConnect).mockReturnValue({
      connect: mockConnect,
      isPending: false,
      error: null,
    } as any)
    
    vi.mocked(wagmi.useDisconnect).mockReturnValue({
      disconnect: mockDisconnect,
    } as any)

    // Mock MetaMask as installed by default
    Object.defineProperty(window, 'ethereum', {
      writable: true,
      value: {
        isMetaMask: true,
        request: vi.fn(),
      },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('MetaMask Detection', () => {
    it('should show loading state while checking MetaMask installation', async () => {
      render(<WalletConnectButton />)
      expect(screen.getByText('Checking MetaMask...')).toBeInTheDocument()
      
      // Wait for the component to finish checking
      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
      })
    })

    it('should show install prompt when MetaMask is not installed', async () => {
      // Mock MetaMask as not installed
      Object.defineProperty(window, 'ethereum', {
        writable: true,
        value: undefined,
      })

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText(/MetaMask is required to use this application/)).toBeInTheDocument()
        expect(screen.getByText('Install MetaMask')).toBeInTheDocument()
      })
    })

    it('should open MetaMask download page when install button is clicked', async () => {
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

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        const installButton = screen.getByText('Install MetaMask')
        fireEvent.click(installButton)
        expect(mockOpen).toHaveBeenCalledWith('https://metamask.io/download/', '_blank')
      })
    })
  })

  describe('Wallet Connection', () => {
    it('should show connect button when wallet is not connected', async () => {
      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('Connect Wallet')).toBeInTheDocument()
      })
    })

    it('should call connect function when connect button is clicked', async () => {
      render(<WalletConnectButton />)
      
      await waitFor(() => {
        const connectButton = screen.getByText('Connect Wallet')
        fireEvent.click(connectButton)
        expect(mockConnect).toHaveBeenCalledWith({ connector: expect.any(Object) })
      })
    })

    it('should show connecting state when connection is pending', async () => {
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: true,
        error: null,
      } as any)

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('Connecting...')).toBeInTheDocument()
      })
    })

    it('should show error message when connection fails', async () => {
      const mockError = new Error('User rejected the request')
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: false,
        error: mockError,
      } as any)

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('User rejected the request')).toBeInTheDocument()
        expect(screen.getByText('Try Again')).toBeInTheDocument()
      })
    })

    it('should show generic error message when error has no message', async () => {
      const mockError = new Error()
      vi.mocked(wagmi.useConnect).mockReturnValue({
        connect: mockConnect,
        isPending: false,
        error: mockError,
      } as any)

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('Failed to connect wallet. Please try again.')).toBeInTheDocument()
      })
    })
  })

  describe('Connected State', () => {
    const mockAddress = '0x1234567890123456789012345678901234567890'

    beforeEach(() => {
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: mockAddress,
        isConnected: true,
      } as any)
    })

    it('should show connected account information', async () => {
      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('Connected Account')).toBeInTheDocument()
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
        expect(screen.getByText('Disconnect Wallet')).toBeInTheDocument()
      })
    })

    it('should call disconnect function when disconnect button is clicked', async () => {
      render(<WalletConnectButton />)
      
      await waitFor(() => {
        const disconnectButton = screen.getByText('Disconnect Wallet')
        fireEvent.click(disconnectButton)
        expect(mockDisconnect).toHaveBeenCalled()
      })
    })

    it('should format address correctly', async () => {
      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('0x1234...7890')).toBeInTheDocument()
      })
    })
  })

  describe('Address Formatting', () => {
    it('should format long addresses correctly', async () => {
      const longAddress = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcdef'
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: longAddress,
        isConnected: true,
      } as any)

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('0xabcd...cdef')).toBeInTheDocument()
      })
    })

    it('should format short addresses correctly', async () => {
      const shortAddress = '0x123456789012'
      vi.mocked(wagmi.useAccount).mockReturnValue({
        address: shortAddress,
        isConnected: true,
      } as any)

      render(<WalletConnectButton />)
      
      await waitFor(() => {
        expect(screen.getByText('0x1234...9012')).toBeInTheDocument()
      })
    })
  })
})