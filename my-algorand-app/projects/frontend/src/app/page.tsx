'use client'

import { ConnectWallet } from '@/components/ConnectWallet'
import { PoolStats } from '@/components/PoolStats'
import { UserStats } from '@/components/UserStats'
import { DepositForm } from '@/components/DepositForm'
import { WithdrawForm } from '@/components/WithdrawForm'
import { ClaimRewards } from '@/components/ClaimRewards'

import { useRevenueShare } from '@/hooks/useRevenueShare'

export default function Dashboard() {
  const {
    poolInfo,
    pendingRewards,
    userStake,
    loading,
    error,
    deposit,
    withdraw,
    claimRewards,

    refresh,
    isConnected,
    appId,
  } = useRevenueShare()

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Revenue Share</h1>
          <p className="text-gray-400 mt-1">Stake capital. Earn revenue. Withdraw anytime.</p>
        </div>
        <ConnectWallet />
      </div>

      {/* App ID notice */}
      {appId === 0n && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-xl p-4 mb-6">
          <p className="text-yellow-300 text-sm">
            Set <code className="bg-gray-800 px-1 rounded">NEXT_PUBLIC_APP_ID</code> environment variable to your deployed YieldAggregator app ID.
          </p>
        </div>
      )}

      {/* Global error */}
      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6">
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      <div className="flex flex-col gap-6">
        {/* Pool Stats */}
        <PoolStats poolInfo={poolInfo} />

        {/* User Stats */}
        <UserStats userStake={userStake} pendingRewards={pendingRewards} isConnected={isConnected} />

        {/* Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DepositForm onDeposit={deposit} loading={loading} isConnected={isConnected} />
          <WithdrawForm onWithdraw={withdraw} loading={loading} isConnected={isConnected} maxAmount={userStake} />
        </div>

        {/* Claim */}
        <ClaimRewards pendingRewards={pendingRewards} onClaim={claimRewards} loading={loading} isConnected={isConnected} />

        {/* Refresh */}
        <div className="flex justify-center">
          <button
            onClick={refresh}
            disabled={loading}
            className="text-sm text-gray-400 hover:text-white transition-colors disabled:opacity-50"
          >
            Refresh data
          </button>
        </div>
      </div>
    </div>
  )
}
