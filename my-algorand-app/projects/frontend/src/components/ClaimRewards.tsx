'use client'

function formatAlgo(microAlgo: bigint): string {
  const algo = Number(microAlgo) / 1_000_000
  return algo.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

export function ClaimRewards({
  pendingRewards,
  onClaim,
  loading,
  isConnected,
}: {
  pendingRewards: bigint
  onClaim: () => Promise<void>
  loading: boolean
  isConnected: boolean
}) {
  const hasPending = pendingRewards > 0n

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h3 className="text-md font-semibold text-gray-200 mb-3">Claim Revenue</h3>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-400">Available to claim</p>
          <p className="text-xl font-bold text-emerald-400">{formatAlgo(pendingRewards)} ALGO</p>
        </div>
        <button
          onClick={onClaim}
          disabled={!isConnected || loading || !hasPending}
          className="px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Claiming...' : 'Claim'}
        </button>
      </div>
    </div>
  )
}
