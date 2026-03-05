'use client'

function formatAlgo(microAlgo: bigint): string {
  const algo = Number(microAlgo) / 1_000_000
  return algo.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

export function UserStats({
  userStake,
  pendingRewards,
  isConnected,
}: {
  userStake: bigint
  pendingRewards: bigint
  isConnected: boolean
}) {
  if (!isConnected) {
    return (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Your Position</h2>
        <p className="text-gray-400">Connect your wallet to view your position.</p>
      </div>
    )
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-gray-200 mb-4">Your Position</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-sm text-gray-400">Your Stake</p>
          <p className="text-2xl font-bold text-white">{formatAlgo(userStake)} ALGO</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-sm text-gray-400">Pending Revenue</p>
          <p className="text-2xl font-bold text-emerald-400">{formatAlgo(pendingRewards)} ALGO</p>
        </div>
      </div>
    </div>
  )
}
