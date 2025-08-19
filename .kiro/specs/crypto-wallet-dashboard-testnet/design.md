# Design Document

## Overview

The crypto wallet dashboard testnet is a Next.js 14 application that provides a Web3 interface for users to connect their MetaMask wallet and view cryptocurrency balances across Holesky and Optimism Sepolia testnets. The application uses the App Router architecture with TypeScript, leveraging wagmi for wallet connection management and viem for blockchain interactions.

## Architecture

### Technology Stack

- **Frontend Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **Web3 Libraries**: 
  - wagmi v2 for wallet connection and React hooks
  - viem for low-level blockchain interactions
  - @wagmi/core for core functionality
- **Wallet Integration**: MetaMask via wagmi connectors
- **Supported Networks**: Holesky testnet, Optimism Sepolia testnet

### Application Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout with providers
│   ├── page.tsx            # Dashboard page
│   └── globals.css         # Global styles
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── WalletConnectButton.tsx
│   ├── ChainSelector.tsx
│   ├── AccountList.tsx
│   └── BalanceCard.tsx
├── lib/
│   ├── wagmi-config.ts     # wagmi configuration
│   ├── chains.ts           # Chain configurations
│   ├── tokens.ts           # ERC20 token definitions
│   └── utils.ts            # Utility functions
└── hooks/
    ├── useBalances.ts      # Custom hook for balance fetching
    └── useTokenBalances.ts # Custom hook for ERC20 balances
```

## Components and Interfaces

### Core Components

#### WalletConnectButton
- **Purpose**: Handle MetaMask connection/disconnection
- **State**: Connection status, loading states
- **Props**: None (uses wagmi hooks internally)
- **Functionality**: 
  - Display "Connect Wallet" when disconnected
  - Show connected address and "Disconnect" when connected
  - Handle connection errors and MetaMask detection

#### ChainSelector
- **Purpose**: Allow users to switch between supported testnets
- **Props**: 
  - `currentChain: Chain`
  - `onChainChange: (chain: Chain) => void`
- **State**: Loading state during chain switching
- **Functionality**:
  - Dropdown with Holesky and Optimism Sepolia options
  - Trigger chain switching via wagmi
  - Display current chain status

#### AccountList
- **Purpose**: Display all connected accounts with their balances
- **Props**:
  - `accounts: Address[]`
  - `currentChain: Chain`
- **Functionality**:
  - Render BalanceCard for each account
  - Handle loading states
  - Display empty state when no accounts

#### BalanceCard
- **Purpose**: Show native and ERC20 balances for a single account
- **Props**:
  - `account: Address`
  - `chain: Chain`
- **State**: Balance data, loading states, error states
- **Functionality**:
  - Display account address (truncated)
  - Show native ETH balance
  - Show configured ERC20 token balances
  - Handle balance refresh

### Data Models

#### Chain Configuration
```typescript
interface ChainConfig {
  id: number;
  name: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: {
    default: { http: string[] };
  };
  blockExplorers: {
    default: { name: string; url: string };
  };
}
```

#### Token Configuration
```typescript
interface TokenConfig {
  address: Address;
  symbol: string;
  decimals: number;
  chainId: number;
}
```

#### Balance Data
```typescript
interface BalanceData {
  native: {
    value: bigint;
    formatted: string;
    symbol: string;
  };
  tokens: Array<{
    address: Address;
    symbol: string;
    value: bigint;
    formatted: string;
  }>;
}
```

## Data Flow

### Wallet Connection Flow
1. User clicks "Connect Wallet" button
2. WalletConnectButton triggers wagmi `connect()` function
3. MetaMask prompt appears for user authorization
4. On success, wagmi updates connection state
5. AccountList receives connected accounts and renders BalanceCards
6. Each BalanceCard fetches balances for its assigned account

### Chain Switching Flow
1. User selects different chain from ChainSelector dropdown
2. ChainSelector calls wagmi `switchChain()` function
3. MetaMask prompts user to switch networks
4. On success, all BalanceCards re-fetch balances for new chain
5. UI updates to reflect new chain context

### Balance Fetching Flow
1. BalanceCard component mounts or chain changes
2. useBalances hook triggers:
   - Native balance fetch via viem `getBalance()`
   - ERC20 balance fetches via viem `readContract()` with ERC20 ABI
3. Balance data updates trigger component re-renders
4. Loading states and errors are handled gracefully

## Error Handling

### Connection Errors
- **MetaMask Not Installed**: Display installation prompt with link
- **User Rejection**: Show user-friendly message, allow retry
- **Network Errors**: Display error message with retry option

### Balance Fetching Errors
- **RPC Errors**: Show "Unable to fetch balance" with retry button
- **Invalid Token Contracts**: Log error, display "N/A" for affected tokens
- **Rate Limiting**: Implement exponential backoff retry logic

### Chain Switching Errors
- **Unsupported Chain**: Display error, maintain current chain
- **User Rejection**: Show message, keep current chain selection
- **Network Addition Required**: Guide user through adding testnet to MetaMask

## Testing Strategy

### Unit Testing
- **Components**: Test rendering, prop handling, user interactions
- **Hooks**: Test balance fetching logic, error handling, loading states
- **Utilities**: Test address formatting, balance conversion functions

### Integration Testing
- **Wallet Connection**: Test full connection flow with mock wagmi
- **Chain Switching**: Test chain switching with different scenarios
- **Balance Display**: Test balance fetching and display with mock data

### E2E Testing (Optional)
- **Full User Journey**: Connect wallet → switch chains → view balances
- **Error Scenarios**: Test with MetaMask disconnected, wrong network
- **Responsive Design**: Test on different screen sizes

## Performance Considerations

### Optimization Strategies
- **Balance Caching**: Cache balance data with appropriate TTL
- **Debounced Fetching**: Prevent excessive API calls during rapid chain switches
- **Lazy Loading**: Load token balances only when needed
- **Memoization**: Use React.memo for expensive balance calculations

### Bundle Optimization
- **Tree Shaking**: Import only needed wagmi/viem functions
- **Code Splitting**: Lazy load non-critical components
- **Image Optimization**: Use Next.js Image component for chain/token logos

## Security Considerations

### Best Practices
- **Read-Only Operations**: Application only reads blockchain data, no transactions
- **Input Validation**: Validate all addresses and chain IDs
- **Error Boundaries**: Prevent crashes from Web3 errors
- **CSP Headers**: Configure Content Security Policy for enhanced security

### Privacy
- **No Data Storage**: No user data stored on servers
- **Local State Only**: All wallet data remains in browser
- **No Analytics**: Avoid tracking user wallet addresses or balances