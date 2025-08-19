import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { Address, formatUnits } from 'viem'
import { supportedChains } from './chains'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format an Ethereum address for display purposes
 * @param address - The full Ethereum address
 * @param startLength - Number of characters to show at the start (default: 6)
 * @param endLength - Number of characters to show at the end (default: 4)
 * @returns Formatted address string (e.g., "0x1234...abcd")
 */
export function formatAddress(
  address: Address,
  startLength: number = 6,
  endLength: number = 4
): string {
  if (!address || address.length < startLength + endLength) {
    return address
  }
  
  return `${address.slice(0, startLength)}...${address.slice(-endLength)}`
}

/**
 * Format a balance value for display
 * @param value - The raw balance value as bigint
 * @param decimals - Number of decimal places for the token
 * @param displayDecimals - Number of decimal places to show (default: 4)
 * @returns Formatted balance string
 */
export function formatBalance(
  value: bigint,
  decimals: number,
  displayDecimals: number = 4
): string {
  if (value === BigInt(0)) {
    return '0'
  }
  
  const formatted = formatUnits(value, decimals)
  const num = parseFloat(formatted)
  
  // For very small numbers, show more precision
  if (num < 0.0001 && num > 0) {
    return num.toExponential(2)
  }
  
  // For regular numbers, limit decimal places
  return num.toFixed(displayDecimals).replace(/\.?0+$/, '')
}

/**
 * Format a balance with token symbol
 * @param value - The raw balance value as bigint
 * @param decimals - Number of decimal places for the token
 * @param symbol - Token symbol (e.g., "ETH", "DAI")
 * @param displayDecimals - Number of decimal places to show (default: 4)
 * @returns Formatted balance with symbol (e.g., "1.2345 ETH")
 */
export function formatBalanceWithSymbol(
  value: bigint,
  decimals: number,
  symbol: string,
  displayDecimals: number = 4
): string {
  const formattedBalance = formatBalance(value, decimals, displayDecimals)
  return `${formattedBalance} ${symbol}`
}

/**
 * Check if a chain ID is supported by the application
 * @param chainId - The chain ID to validate
 * @returns True if the chain is supported, false otherwise
 */
export function isSupportedChain(chainId: number): boolean {
  return supportedChains.some(chain => chain.id === chainId)
}

/**
 * Get chain information by chain ID
 * @param chainId - The chain ID to look up
 * @returns Chain configuration object or undefined if not found
 */
export function getChainById(chainId: number) {
  return supportedChains.find(chain => chain.id === chainId)
}

/**
 * Get the native currency symbol for a chain
 * @param chainId - The chain ID
 * @returns Native currency symbol or 'ETH' as default
 */
export function getNativeCurrencySymbol(chainId: number): string {
  const chain = getChainById(chainId)
  return chain?.nativeCurrency.symbol || 'ETH'
}

/**
 * Validate if a string is a valid Ethereum address
 * @param address - The address string to validate
 * @returns True if valid Ethereum address format, false otherwise
 */
export function isValidAddress(address: string): address is Address {
  return /^0x[a-fA-F0-9]{40}$/.test(address)
}

/**
 * Get the block explorer URL for a chain
 * @param chainId - The chain ID
 * @returns Block explorer URL or empty string if not found
 */
export function getBlockExplorerUrl(chainId: number): string {
  const chain = getChainById(chainId)
  return chain?.blockExplorers?.default?.url || ''
}

/**
 * Create a block explorer link for an address
 * @param address - The Ethereum address
 * @param chainId - The chain ID
 * @returns Full URL to view the address on the block explorer
 */
export function getAddressExplorerLink(address: Address, chainId: number): string {
  const baseUrl = getBlockExplorerUrl(chainId)
  return baseUrl ? `${baseUrl}/address/${address}` : ''
}