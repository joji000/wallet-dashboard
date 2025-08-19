import { createConfig, http } from 'wagmi'
import { metaMask } from 'wagmi/connectors'
import { holesky, optimismSepolia, supportedChains } from './chains'

// Create wagmi configuration
export const config = createConfig({
  chains: supportedChains,
  connectors: [
    metaMask({
      dappMetadata: {
        name: 'Crypto Wallet Dashboard',
        url: 'http://localhost:3000',
        iconUrl: 'http://localhost:3000/favicon.ico',
      },
    }),
  ],
  transports: {
    [holesky.id]: http(),
    [optimismSepolia.id]: http(),
  },
})

declare module 'wagmi' {
  interface Register {
    config: typeof config
  }
}