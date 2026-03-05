'use client'

import { useWallet } from '@txnlab/use-wallet-react'
import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { AlgoAmount } from '@algorandfoundation/algokit-utils/types/amount'
import { useMemo, useState, useCallback, useEffect } from 'react'
import { YieldAggregatorFactory } from '@/contracts/YieldAggregatorClient'

const APP_ID = BigInt(process.env.NEXT_PUBLIC_APP_ID || '0')

const ALGOD_SERVER = process.env.NEXT_PUBLIC_ALGOD_SERVER || 'https://testnet-api.algonode.cloud'
const ALGOD_PORT = process.env.NEXT_PUBLIC_ALGOD_PORT || '443'
const ALGOD_TOKEN = process.env.NEXT_PUBLIC_ALGOD_TOKEN || ''

export type PoolInfo = {
  totalStaked: bigint
  rewardPerShare: bigint
  totalRewards: bigint
}

export function useRevenueShare() {
  const { activeAddress, transactionSigner } = useWallet()
  const [poolInfo, setPoolInfo] = useState<PoolInfo | null>(null)
  const [pendingRewards, setPendingRewards] = useState<bigint>(0n)
  const [userStake, setUserStake] = useState<bigint>(0n)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const algorand = useMemo(() => {
    return AlgorandClient.fromConfig({
      algodConfig: { server: ALGOD_SERVER, port: ALGOD_PORT, token: ALGOD_TOKEN },
    })
  }, [])

  const client = useMemo(() => {
    if (!activeAddress || APP_ID === 0n) return null
    algorand.setSigner(activeAddress, transactionSigner)
    const factory = algorand.client.getTypedAppFactory(YieldAggregatorFactory, {
      defaultSender: activeAddress,
    })
    return factory.getAppClientById({ appId: APP_ID, defaultSender: activeAddress })
  }, [activeAddress, transactionSigner, algorand])

  const refreshPoolInfo = useCallback(async () => {
    if (!client) return
    try {
      const info = await client.getPoolInfo()
      if (info) {
        setPoolInfo({
          totalStaked: info.totalStaked,
          rewardPerShare: info.rewardPerShare,
          totalRewards: info.totalRewards,
        })
      }
    } catch {
      // Pool info may fail if app not yet set up
    }
  }, [client])

  const refreshUserInfo = useCallback(async () => {
    if (!client || !activeAddress) return
    try {
      const pending = await client.send.getPendingRewards({
        args: { account: activeAddress },
        populateAppCallResources: true,
      })
      setPendingRewards(pending.return ?? 0n)

      const stakeInfo = await client.send.getStakeInfo({
        args: { account: activeAddress },
        populateAppCallResources: true,
      })
      setUserStake(stakeInfo.return?.amount ?? 0n)
    } catch {
      setPendingRewards(0n)
      setUserStake(0n)
    }
  }, [client, activeAddress])

  const refresh = useCallback(async () => {
    await Promise.all([refreshPoolInfo(), refreshUserInfo()])
  }, [refreshPoolInfo, refreshUserInfo])

  useEffect(() => {
    refresh()
  }, [refresh])

  const deposit = useCallback(
    async (amountInAlgo: number) => {
      if (!client || !activeAddress) throw new Error('Not connected')
      setLoading(true)
      setError(null)
      try {
        const microAlgo = BigInt(Math.floor(amountInAlgo * 1_000_000))
        await client.send.deposit({
          args: {
            payTxn: await algorand.createTransaction.payment({
              sender: activeAddress,
              receiver: client.appAddress,
              amount: AlgoAmount.MicroAlgo(microAlgo),
            }),
          },
          populateAppCallResources: true,
        })
        await refresh()
      } catch (e: any) {
        setError(e.message || 'Deposit failed')
        throw e
      } finally {
        setLoading(false)
      }
    },
    [client, activeAddress, algorand, refresh],
  )

  const withdraw = useCallback(
    async (amountInAlgo: number) => {
      if (!client || !activeAddress) throw new Error('Not connected')
      setLoading(true)
      setError(null)
      try {
        const microAlgo = BigInt(Math.floor(amountInAlgo * 1_000_000))
        await client.send.withdraw({
          args: { amount: microAlgo },
          extraFee: AlgoAmount.MicroAlgo(2_000n),
          populateAppCallResources: true,
        })
        await refresh()
      } catch (e: any) {
        setError(e.message || 'Withdraw failed')
        throw e
      } finally {
        setLoading(false)
      }
    },
    [client, activeAddress, algorand, refresh],
  )

  const claimRewards = useCallback(async () => {
    if (!client || !activeAddress) throw new Error('Not connected')
    setLoading(true)
    setError(null)
    try {
      await client.send.claimRewards({
        args: {},
        extraFee: AlgoAmount.MicroAlgo(1_000n),
        populateAppCallResources: true,
      })
      await refresh()
    } catch (e: any) {
      setError(e.message || 'Claim failed')
      throw e
    } finally {
      setLoading(false)
    }
  }, [client, activeAddress, refresh])

  const addRewards = useCallback(
    async (amountInAlgo: number) => {
      if (!client || !activeAddress) throw new Error('Not connected')
      setLoading(true)
      setError(null)
      try {
        const microAlgo = BigInt(Math.floor(amountInAlgo * 1_000_000))
        await client.send.addRewards({
          args: {
            payTxn: await algorand.createTransaction.payment({
              sender: activeAddress,
              receiver: client.appAddress,
              amount: AlgoAmount.MicroAlgo(microAlgo),
            }),
          },
          populateAppCallResources: true,
        })
        await refresh()
      } catch (e: any) {
        setError(e.message || 'Add rewards failed')
        throw e
      } finally {
        setLoading(false)
      }
    },
    [client, activeAddress, algorand, refresh],
  )

  return {
    poolInfo,
    pendingRewards,
    userStake,
    loading,
    error,
    deposit,
    withdraw,
    claimRewards,
    addRewards,
    refresh,
    isConnected: !!activeAddress,
    appId: APP_ID,
  }
}
