'use client'

import { NetworkId, WalletId, WalletManager, WalletProvider } from '@txnlab/use-wallet-react'
import { useMemo, type ReactNode } from 'react'

export function Providers({ children }: { children: ReactNode }) {
  const walletManager = useMemo(() => {
    return new WalletManager({
      wallets: [
        {
          id: WalletId.PERA,
        },
      ],
      defaultNetwork: NetworkId.TESTNET,
      networks: {
        [NetworkId.TESTNET]: {
          algod: {
            baseServer: 'https://testnet-api.algonode.cloud',
            port: '443',
            token: '',
          },
        },
      },
    })
  }, [])

  return <WalletProvider manager={walletManager}>{children}</WalletProvider>
}
