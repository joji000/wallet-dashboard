# Crypto Wallet Dashboard - Testnet Edition

A modern, responsive web application for viewing cryptocurrency balances across multiple testnet networks. Built with Next.js, TypeScript, and Web3 technologies, this project demonstrates best practices in React development, Web3 integration, and performance optimization.

## 🌟 About This Project

This project was created as my **first practice using Kiro's Spec Mode** - an AI-assisted development workflow that helped transform a rough idea into a fully-featured application through systematic requirements gathering, design, and implementation.

### What is Kiro Spec Mode?

Kiro Spec Mode is an innovative development approach that guides you through:
1. **Requirements Gathering** - Converting ideas into structured user stories and acceptance criteria
2. **Design Documentation** - Creating comprehensive technical designs and architecture
3. **Task Planning** - Breaking down implementation into manageable, testable tasks
4. **Iterative Development** - Building features incrementally with continuous feedback

This project showcases how Spec Mode can help developers, especially those new to complex Web3 applications, create production-ready software with proper architecture, testing, and documentation.

## 🚀 Features

### Core Functionality
- **Multi-Wallet Support** - Connect and manage multiple MetaMask accounts
- **Multi-Network Support** - Switch between Holesky and Optimism Sepolia testnets
- **Real-time Balance Tracking** - View native ETH and ERC20 token balances
- **Responsive Design** - Works seamlessly on desktop and mobile devices
- **Error Handling** - Comprehensive error boundaries and user-friendly error messages

### Advanced Features
- **Performance Optimizations** - Intelligent caching, debouncing, and React.memo optimizations
- **Retry Logic** - Automatic retry mechanisms for failed network requests
- **Loading States** - Skeleton loaders and progressive loading indicators
- **Chain Switching** - Seamless network switching with cache invalidation
- **Accessibility** - WCAG compliant components and keyboard navigation

## 🛠 Technology Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling
- **Radix UI** - Accessible component primitives
- **Lucide React** - Beautiful icons

### Web3 Integration
- **Wagmi** - React hooks for Ethereum
- **Viem** - TypeScript Ethereum library
- **MetaMask** - Wallet connection and interaction

### Testing & Quality
- **Vitest** - Fast unit testing framework
- **Testing Library** - Component testing utilities
- **ESLint** - Code linting and formatting
- **TypeScript** - Static type checking

### Performance & Monitoring
- **Custom Caching System** - Intelligent balance caching with TTL
- **Debouncing Utilities** - Prevent excessive API calls
- **Performance Monitoring** - Track metrics and optimization effectiveness
- **Bundle Optimization** - Tree shaking and code splitting

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router pages
├── components/             # React components
│   ├── ui/                # Reusable UI components
│   └── __tests__/         # Component tests
├── hooks/                 # Custom React hooks
│   └── __tests__/         # Hook tests
├── lib/                   # Utility libraries
│   ├── cache.ts          # Balance caching system
│   ├── debounce.ts       # Debouncing utilities
│   ├── performance.ts    # Performance monitoring
│   └── retry.ts          # Retry logic
├── test/                  # Test utilities and integration tests
└── .kiro/                 # Kiro Spec Mode documentation
    └── specs/             # Requirements, design, and tasks
```

## 🚦 Getting Started

### Prerequisites
- Node.js 18+ and npm
- MetaMask browser extension
- Access to Holesky and Optimism Sepolia testnets

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd crypto-wallet-dashboard-testnet
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run test         # Run tests in watch mode
npm run test:run     # Run tests once
npm run lint         # Lint code
npm run analyze      # Analyze bundle size
npm run build:analyze # Build and analyze bundle
```

## 🧪 Testing

This project includes comprehensive testing at multiple levels:

- **Unit Tests** - Individual component and hook testing
- **Integration Tests** - End-to-end user flow testing
- **Performance Tests** - Caching and optimization validation

Run tests with:
```bash
npm run test:run
```

## 🎯 Supported Networks

### Holesky Testnet
- **Chain ID**: 17000
- **Native Currency**: ETH
- **RPC**: Public Holesky endpoints
- **Supported Tokens**: DAI, USDC (testnet versions)

### Optimism Sepolia
- **Chain ID**: 11155420
- **Native Currency**: ETH
- **RPC**: Public Optimism Sepolia endpoints
- **Supported Tokens**: DAI, USDC (testnet versions)

## 🔧 Configuration

### Adding New Networks
1. Update `src/lib/chains.ts` with new chain configuration
2. Add token contracts in `src/lib/tokens.ts`
3. Update the chain selector component

### Adding New Tokens
1. Add token configuration to `src/lib/tokens.ts`
2. Tokens will automatically appear in the balance display

## 📊 Performance Features

This application includes several performance optimizations:

### Caching System
- **Native Balance Caching** - 30-second TTL
- **Token Balance Caching** - 60-second TTL
- **Automatic Cache Invalidation** - On chain switches
- **Memory Management** - Automatic cleanup of expired entries

### Debouncing
- **Chain Switching** - 1000ms debounce to prevent spam
- **Balance Fetching** - 500ms debounce for rapid updates
- **Test-Friendly** - Disabled in test environment

### React Optimizations
- **Component Memoization** - Prevent unnecessary re-renders
- **Bundle Optimization** - Tree shaking and code splitting
- **Lazy Loading** - Progressive component loading

## 🐛 Troubleshooting

### Common Issues

**MetaMask Not Detected**
- Ensure MetaMask extension is installed and enabled
- Refresh the page after installing MetaMask

**Network Connection Errors**
- Check your internet connection
- Try switching to a different RPC endpoint
- Ensure the selected network is added to MetaMask

**Balance Not Loading**
- Verify you're connected to the correct network
- Check if you have test tokens in your wallet
- Try refreshing balances manually

**Hydration Errors**
- This has been fixed in the latest version
- Clear browser cache if issues persist

## 🤝 Contributing

This project was built as a learning exercise using Kiro Spec Mode, but contributions are welcome!

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Submit a pull request

## 📚 Learning Resources

### Kiro Spec Mode
- Learn more about Kiro's AI-assisted development workflow
- Explore the `.kiro/specs/` directory to see the complete development process
- See how requirements evolved into design and implementation tasks

### Web3 Development
- [Wagmi Documentation](https://wagmi.sh/)
- [Viem Documentation](https://viem.sh/)
- [MetaMask Developer Docs](https://docs.metamask.io/)

### Next.js & React
- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 🎓 What I Learned

Through building this project with Kiro Spec Mode, I gained experience in:

- **Structured Development** - Following a systematic approach from idea to implementation
- **Web3 Integration** - Working with wallets, networks, and blockchain data
- **Performance Optimization** - Implementing caching, debouncing, and React optimizations
- **Testing Strategies** - Writing comprehensive tests for complex async operations
- **Error Handling** - Building resilient applications with proper error boundaries
- **TypeScript** - Leveraging type safety in complex applications
- **Modern React Patterns** - Hooks, context, and performance optimization techniques

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- **Kiro AI** - For the innovative Spec Mode that guided this project's development
- **Wagmi Team** - For excellent Web3 React hooks
- **Viem Team** - For the powerful TypeScript Ethereum library
- **Next.js Team** - For the amazing React framework
- **Open Source Community** - For all the tools and libraries that made this possible

---

**Built with ❤️ using Kiro Spec Mode - My first AI-assisted development experience!**

*This README serves as both documentation and a testament to how AI-assisted development can help create well-structured, production-ready applications.*