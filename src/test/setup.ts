import '@testing-library/jest-dom'
import { vi, beforeEach, afterEach } from 'vitest'

// Mock window.ethereum for MetaMask detection
Object.defineProperty(window, 'ethereum', {
  writable: true,
  value: {
    isMetaMask: true,
    request: vi.fn(),
  },
})

// Mock window.open
Object.defineProperty(window, 'open', {
  writable: true,
  value: vi.fn(),
})

// Mock lucide-react icons
vi.mock('lucide-react', async (importOriginal) => {
  const actual = await importOriginal() as any
  return {
    ...actual,
    ChevronDown: vi.fn(() => null),
    Check: vi.fn(() => null),
    Loader2: vi.fn(() => null),
    AlertTriangle: vi.fn(() => null),
    RefreshCw: vi.fn(() => null),
    Clock: vi.fn(() => null),
    Wallet: vi.fn(() => null),
  }
})

// Setup and cleanup
beforeEach(() => {
  vi.clearAllMocks()
  
  // Clear cache before each test
  try {
    const { balanceCache } = require('@/lib/cache')
    balanceCache.clearAll()
  } catch (e) {
    // Cache module might not be available in all tests
  }
  
  // Reset performance monitor
  try {
    const { performanceMonitor } = require('@/lib/performance')
    performanceMonitor.reset()
  } catch (e) {
    // Performance module might not be available in all tests
  }
})

afterEach(() => {
  vi.restoreAllMocks()
})