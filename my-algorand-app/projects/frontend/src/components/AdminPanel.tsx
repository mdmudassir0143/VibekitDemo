'use client'

import { useState } from 'react'

export function AdminPanel({
  onAddRewards,
  loading,
  isConnected,
}: {
  onAddRewards: (amount: number) => Promise<void>
  loading: boolean
  isConnected: boolean
}) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const num = parseFloat(amount)
    if (!num || num <= 0) {
      setError('Enter a valid amount')
      return
    }
    try {
      await onAddRewards(num)
      setAmount('')
      setSuccess(`Successfully distributed ${num} ALGO in revenue!`)
    } catch (e: any) {
      setError(e.message || 'Failed to add rewards')
    }
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-yellow-700/50">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs bg-yellow-600 text-black px-2 py-0.5 rounded font-semibold">ADMIN</span>
        <h3 className="text-md font-semibold text-gray-200">Distribute Revenue</h3>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex gap-2">
          <input
            type="number"
            step="0.000001"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Revenue amount in ALGO"
            disabled={!isConnected || loading}
            className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!isConnected || loading}
            className="px-6 py-2 rounded-lg bg-yellow-600 hover:bg-yellow-700 text-black font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Distributing...' : 'Distribute'}
          </button>
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        {success && <p className="text-emerald-400 text-sm">{success}</p>}
      </form>
    </div>
  )
}
