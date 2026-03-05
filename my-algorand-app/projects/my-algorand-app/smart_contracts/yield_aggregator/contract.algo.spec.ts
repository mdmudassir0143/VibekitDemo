import { Uint64 } from '@algorandfoundation/algorand-typescript'
import { TestExecutionContext } from '@algorandfoundation/algorand-typescript-testing'
import { afterEach, describe, expect, it } from 'vitest'
import { YieldAggregator } from './contract.algo'

describe('YieldAggregator contract', () => {
  const ctx = new TestExecutionContext()

  afterEach(() => {
    ctx.reset()
  })

  it('initializes with correct default values', () => {
    const contract = ctx.contract.create(YieldAggregator)

    // Access state directly
    expect(contract.totalStaked.value).toEqual(Uint64(0))
    expect(contract.rewardPerShare.value).toEqual(Uint64(0))
    expect(contract.totalRewards.value).toEqual(Uint64(0))
    expect(contract.minStake.value).toEqual(Uint64(1_000_000))
  })

  it('sets admin to creator on construction', () => {
    const contract = ctx.contract.create(YieldAggregator)

    expect(contract.admin.hasValue).toBe(true)
  })

  it('deposits ALGO and updates state', () => {
    const contract = ctx.contract.create(YieldAggregator)
    const appAddress = ctx.ledger.getApplicationForContract(contract).address

    const payTxn = ctx.any.txn.payment({
      sender: ctx.defaultSender,
      receiver: appAddress,
      amount: Uint64(2_000_000),
    })

    ctx.txn
      .createScope([
        payTxn,
        ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
      ], 1)
      .execute(() => {
        contract.deposit(payTxn)
      })

    expect(contract.totalStaked.value).toEqual(Uint64(2_000_000))
  })

  it('rejects deposit below minimum stake', () => {
    const contract = ctx.contract.create(YieldAggregator)
    const appAddress = ctx.ledger.getApplicationForContract(contract).address

    const payTxn = ctx.any.txn.payment({
      sender: ctx.defaultSender,
      receiver: appAddress,
      amount: Uint64(500_000),
    })

    expect(() => {
      ctx.txn
        .createScope([
          payTxn,
          ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
        ], 1)
        .execute(() => {
          contract.deposit(payTxn)
        })
    }).toThrow()
  })

  it('getPendingRewards returns 0 for non-staker', () => {
    const contract = ctx.contract.create(YieldAggregator)
    const account = ctx.any.account()

    ctx.txn
      .createScope([
        ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
      ])
      .execute(() => {
        const pending = contract.getPendingRewards(account)
        expect(pending).toEqual(Uint64(0))
      })
  })

  it('getPoolInfo returns correct values', () => {
    const contract = ctx.contract.create(YieldAggregator)

    ctx.txn
      .createScope([
        ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
      ])
      .execute(() => {
        const poolInfo = contract.getPoolInfo()
        expect(poolInfo.totalStaked).toEqual(Uint64(0))
        expect(poolInfo.rewardPerShare).toEqual(Uint64(0))
        expect(poolInfo.totalRewards).toEqual(Uint64(0))
      })
  })

  it('withdraws ALGO correctly', () => {
    const contract = ctx.contract.create(YieldAggregator)
    const appAddress = ctx.ledger.getApplicationForContract(contract).address

    // Deposit first
    const payTxn = ctx.any.txn.payment({
      sender: ctx.defaultSender,
      receiver: appAddress,
      amount: Uint64(5_000_000),
    })

    ctx.txn
      .createScope([
        payTxn,
        ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
      ], 1)
      .execute(() => {
        contract.deposit(payTxn)
      })

    // Withdraw
    ctx.txn
      .createScope([
        ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
      ])
      .execute(() => {
        contract.withdraw(Uint64(2_000_000))
      })

    expect(contract.totalStaked.value).toEqual(Uint64(3_000_000))
  })

  it('rejects withdraw with no stake', () => {
    const contract = ctx.contract.create(YieldAggregator)

    expect(() => {
      ctx.txn
        .createScope([
          ctx.any.txn.applicationCall({ appId: contract, sender: ctx.defaultSender }),
        ])
        .execute(() => {
          contract.withdraw(Uint64(1_000_000))
        })
    }).toThrow()
  })
})
