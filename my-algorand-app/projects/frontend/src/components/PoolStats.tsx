'use client'

import type { PoolInfo } from '@/hooks/useRevenueShare'

function formatAlgo(microAlgo: bigint): string {
  const algo = Number(microAlgo) / 1_000_000
  return algo.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

export function PoolStats({ poolInfo }: { poolInfo: PoolInfo | null }) {
  if (!poolInfo) {
    return (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h2 className="text-lg font-semibold text-gray-200 mb-4">Pool Overview</h2>
        <p className="text-gray-400">Connect wallet and set App ID to view pool stats.</p>
      </div>
    )
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-gray-200 mb-4">Pool Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-sm text-gray-400">Total Capital Staked</p>
          <p className="text-2xl font-bold text-white">{formatAlgo(poolInfo.totalStaked)} ALGO</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-sm text-gray-400">Total Revenue Distributed</p>
          <p className="text-2xl font-bold text-emerald-400">{formatAlgo(poolInfo.totalRewards)} ALGO</p>
        </div>
        <div className="bg-gray-900 rounded-lg p-4">
          <p className="text-sm text-gray-400">Reward Per Share</p>
          <p className="text-2xl font-bold text-indigo-400">{formatAlgo(poolInfo.rewardPerShare)} ALGO</p>
        </div>
      </div>
    </div>
  )
}
