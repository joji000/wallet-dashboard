import { Address } from 'viem'

export interface TokenConfig {
  address: Address
  symbol: string
  decimals: number
  chainId: number
  name: string
}

// Holesky testnet token contracts
export const holeskyTokens: TokenConfig[] = [
  {
    address: '0x11fE4B6AE13d2a6055C8D9cF65c55bac32B5d844' as Address, // Testnet DAI on Holesky
    symbol: 'DAI',
    decimals: 18,
    chainId: 17000,
    name: 'Dai Stablecoin',
  },
  {
    address: '0xA0b86a33E6441E8C8C7014b37d1d5b4e6F2b7e2d' as Address, // Testnet USDC on Holesky
    symbol: 'USDC',
    decimals: 6,
    chainId: 17000,
    name: 'USD Coin',
  },
]

// Optimism Sepolia testnet token contracts
export const optimismSepoliaTokens: TokenConfig[] = [
  {
    address: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1' as Address, // Testnet DAI on Optimism Sepolia
    symbol: 'DAI',
    decimals: 18,
    chainId: 11155420,
    name: 'Dai Stablecoin',
  },
  {
    address: '0x7E07E15D2a87A24492740D16f5bdF58c16db0c4E' as Address, // Testnet USDC on Optimism Sepolia
    symbol: 'USDC',
    decimals: 6,
    chainId: 11155420,
    name: 'USD Coin',
  },
]

// Token mapping by chain ID
export const tokensByChain: Record<number, TokenConfig[]> = {
  17000: holeskyTokens, // Holesky
  11155420: optimismSepoliaTokens, // Optimism Sepolia
}

// Get tokens for a specific chain
export function getTokensForChain(chainId: number): TokenConfig[] {
  return tokensByChain[chainId] || []
}

// Standard ERC20 ABI for balance reading
export const erc20Abi = [
  {
    constant: true,
    inputs: [{ name: '_owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: 'balance', type: 'uint256' }],
    type: 'function',
  },
  {
    constant: true,
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    type: 'function',
  },
  {
    constant: true,
    inputs: [],
    name: 'symbol',
    outputs: [{ name: '', type: 'string' }],
    type: 'function',
  },
] as const