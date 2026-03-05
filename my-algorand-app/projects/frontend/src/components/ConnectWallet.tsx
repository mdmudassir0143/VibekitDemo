'use client'

import { useWallet } from '@txnlab/use-wallet-react'

export function ConnectWallet() {
  const { activeAddress, wallets, isReady } = useWallet()

  if (!isReady) {
    return (
      <button disabled className="px-4 py-2 rounded-lg bg-gray-600 text-gray-400 cursor-not-allowed">
        Loading...
      </button>
    )
  }

  if (activeAddress) {
    const activeWallet = wallets.find((w) => w.isActive)
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-300 font-mono">
          {activeAddress.slice(0, 6)}...{activeAddress.slice(-4)}
        </span>
        <button
          onClick={() => activeWallet?.disconnect()}
          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition-colors"
        >
          Disconnect
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-2">
      {wallets.map((wallet) => (
        <button
          key={wallet.id}
          onClick={() => wallet.connect()}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm transition-colors"
        >
          Connect {wallet.metadata.name}
        </button>
      ))}
    </div>
  )
}
