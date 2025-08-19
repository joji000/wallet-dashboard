import { defineChain } from 'viem'

// Holesky Testnet configuration
export const holesky = defineChain({
  id: 17000,
  name: 'Holesky',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://ethereum-holesky-rpc.publicnode.com'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Holesky Explorer',
      url: 'https://holesky.etherscan.io',
    },
  },
  testnet: true,
})

// Optimism Sepolia Testnet configuration
export const optimismSepolia = defineChain({
  id: 11155420,
  name: 'Optimism Sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://sepolia.optimism.io'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Optimism Sepolia Explorer',
      url: 'https://sepolia-optimism.etherscan.io',
    },
  },
  testnet: true,
})

// Export supported chains array
export const supportedChains = [holesky, optimismSepolia] as const