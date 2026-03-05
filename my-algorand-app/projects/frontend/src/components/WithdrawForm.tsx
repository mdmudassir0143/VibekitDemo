'use client'

import { useState } from 'react'

export function WithdrawForm({
  onWithdraw,
  loading,
  isConnected,
  maxAmount,
}: {
  onWithdraw: (amount: number) => Promise<void>
  loading: boolean
  isConnected: boolean
  maxAmount: bigint
}) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')

  const maxAlgo = Number(maxAmount) / 1_000_000

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const num = parseFloat(amount)
    if (!num || num <= 0) {
      setError('Enter a valid amount')
      return
    }
    if (num > maxAlgo) {
      setError(`Maximum withdrawal: ${maxAlgo} ALGO`)
      return
    }
    try {
      await onWithdraw(num)
      setAmount('')
    } catch (e: any) {
      setError(e.message || 'Withdraw failed')
    }
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h3 className="text-md font-semibold text-gray-200 mb-3">Withdraw Capital</h3>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex gap-2">
          <input
            type="number"
            step="0.000001"
            min="0"
            max={maxAlgo}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount in ALGO"
            disabled={!isConnected || loading}
            className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!isConnected || loading}
            className="px-6 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Withdrawing...' : 'Withdraw'}
          </button>
        </div>
        {maxAmount > 0n && (
          <button
            type="button"
            onClick={() => setAmount(maxAlgo.toString())}
            className="text-sm text-indigo-400 hover:text-indigo-300 self-start"
          >
            Max: {maxAlgo} ALGO
          </button>
        )}
        {error && <p className="text-red-400 text-sm">{error}</p>}
      </form>
    </div>
  )
}
