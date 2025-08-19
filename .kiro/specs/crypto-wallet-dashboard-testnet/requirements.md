# Requirements Document

## Introduction

This feature implements a Web3 dashboard application built with Next.js 14 and TypeScript that enables users to connect their MetaMask wallet and view cryptocurrency balances across Holesky and Optimism Sepolia testnets. The dashboard provides a responsive interface using shadcn/ui components to display native coin balances (ETH) and selected ERC20 token balances for all connected accounts, with the ability to switch between supported testnets.

## Requirements

### Requirement 1

**User Story:** As a Web3 user, I want to connect my MetaMask wallet to the dashboard, so that I can view my account information and balances.

#### Acceptance Criteria

1. WHEN the user visits the dashboard THEN the system SHALL display a "Connect Wallet" button
2. WHEN the user clicks the "Connect Wallet" button THEN the system SHALL prompt MetaMask connection
3. WHEN MetaMask connection is successful THEN the system SHALL display all connected accounts
4. WHEN the wallet is connected THEN the system SHALL show a "Disconnect" option
5. IF MetaMask is not installed THEN the system SHALL display an appropriate error message

### Requirement 2

**User Story:** As a connected user, I want to switch between Holesky and Optimism Sepolia testnets, so that I can view my balances on different networks.

#### Acceptance Criteria

1. WHEN the wallet is connected THEN the system SHALL display a chain selector dropdown
2. WHEN the user selects Holesky THEN the system SHALL switch to Holesky testnet
3. WHEN the user selects Optimism Sepolia THEN the system SHALL switch to Optimism Sepolia testnet
4. WHEN the chain is switched THEN the system SHALL update all displayed balances accordingly
5. IF chain switching fails THEN the system SHALL display an error message and maintain current chain

### Requirement 3

**User Story:** As a connected user, I want to view my native coin balances, so that I can see how much ETH I have on each testnet.

#### Acceptance Criteria

1. WHEN the wallet is connected THEN the system SHALL fetch native coin balance for each account
2. WHEN on Holesky THEN the system SHALL display ETH balance from Holesky testnet
3. WHEN on Optimism Sepolia THEN the system SHALL display ETH balance from Optimism Sepolia testnet
4. WHEN balances are loading THEN the system SHALL show loading indicators
5. IF balance fetching fails THEN the system SHALL display "Unable to fetch balance" message

### Requirement 4

**User Story:** As a connected user, I want to view my ERC20 token balances, so that I can see my testnet token holdings like DAI or USDC.

#### Acceptance Criteria

1. WHEN the wallet is connected THEN the system SHALL fetch ERC20 token balances for supported tokens
2. WHEN displaying token balances THEN the system SHALL show token symbol and amount
3. WHEN token balance is zero THEN the system SHALL display "0" instead of hiding the token
4. WHEN on different chains THEN the system SHALL fetch appropriate testnet token contracts
5. IF token balance fetching fails THEN the system SHALL display "Unable to fetch token balance"

### Requirement 5

**User Story:** As a user, I want a responsive and well-designed interface, so that I can use the dashboard effectively on different devices.

#### Acceptance Criteria

1. WHEN viewing on desktop THEN the system SHALL display components in an optimal layout
2. WHEN viewing on mobile THEN the system SHALL adapt layout for smaller screens
3. WHEN displaying account information THEN the system SHALL use shadcn/ui card components
4. WHEN showing balances THEN the system SHALL organize information in clear, readable cards
5. WHEN loading data THEN the system SHALL provide appropriate loading states and feedback

### Requirement 6

**User Story:** As a connected user, I want to see all my connected accounts with their respective balances, so that I can manage multiple accounts from one interface.

#### Acceptance Criteria

1. WHEN multiple accounts are connected THEN the system SHALL display all accounts in a list
2. WHEN displaying each account THEN the system SHALL show the account address
3. WHEN displaying each account THEN the system SHALL show native coin balance
4. WHEN displaying each account THEN the system SHALL show ERC20 token balances
5. WHEN account data is loading THEN the system SHALL show loading state for that specific account