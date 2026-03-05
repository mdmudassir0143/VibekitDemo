import type { uint64, bytes } from '@algorandfoundation/algorand-typescript'
import {
  Contract,
  contract,
  GlobalState,
  BoxMap,
  Account,
  Txn,
  Global,
  gtxn,
  itxn,
  assert,
  clone,
  Uint64,
  readonly,
} from '@algorandfoundation/algorand-typescript'

type StakeInfo = {
  amount: uint64
  rewardDebt: uint64
}

const SCALE: uint64 = Uint64(1_000_000)

@contract({ stateTotals: { globalUints: 4, globalBytes: 1 } })
export class YieldAggregator extends Contract {
  totalStaked = GlobalState<uint64>({ initialValue: Uint64(0) })
  rewardPerShare = GlobalState<uint64>({ initialValue: Uint64(0) })
  totalRewards = GlobalState<uint64>({ initialValue: Uint64(0) })
  admin = GlobalState<bytes>()
  minStake = GlobalState<uint64>({ initialValue: Uint64(1_000_000) })

  stakes = BoxMap<Account, StakeInfo>({ keyPrefix: 'stakes' })

  public constructor() {
    super()
    this.admin.value = Txn.sender.bytes
  }

  private calculatePending(stakeAmount: uint64, rewardDebt: uint64): uint64 {
    const earned: uint64 = (stakeAmount * this.rewardPerShare.value) / SCALE
    return earned - rewardDebt
  }

  private calculateDebt(stakeAmount: uint64): uint64 {
    return (stakeAmount * this.rewardPerShare.value) / SCALE
  }

  private sendReward(pending: uint64): void {
    itxn
      .payment({
        receiver: Txn.sender,
        amount: pending,
        fee: Uint64(0),
      })
      .submit()
  }

  public deposit(payTxn: gtxn.PaymentTxn): void {
    assert(payTxn.receiver === Global.currentApplicationAddress, 'Payment must be to app')
    assert(payTxn.amount >= this.minStake.value, 'Below minimum stake')

    const stakeBox = this.stakes(Txn.sender)

    if (stakeBox.exists) {
      const stake = clone(stakeBox.value)
      // Claim pending rewards before updating
      const pending: uint64 = this.calculatePending(stake.amount, stake.rewardDebt)
      if (pending > Uint64(0)) {
        this.sendReward(pending)
      }
      // Update stake
      const newAmount: uint64 = stake.amount + payTxn.amount
      const updated: StakeInfo = {
        amount: newAmount,
        rewardDebt: this.calculateDebt(newAmount),
      }
      stakeBox.value = clone(updated)
    } else {
      const newStake: StakeInfo = {
        amount: payTxn.amount,
        rewardDebt: this.calculateDebt(payTxn.amount),
      }
      stakeBox.value = clone(newStake)
    }

    this.totalStaked.value = this.totalStaked.value + payTxn.amount
  }

  public withdraw(amount: uint64): void {
    assert(this.stakes(Txn.sender).exists, 'No stake found')
    const stake = clone(this.stakes(Txn.sender).value)
    assert(stake.amount >= amount, 'Insufficient stake')

    // Claim pending rewards before updating
    const pending: uint64 = this.calculatePending(stake.amount, stake.rewardDebt)
    if (pending > Uint64(0)) {
      this.sendReward(pending)
    }

    // Update stake
    const newAmount: uint64 = stake.amount - amount
    const updated: StakeInfo = {
      amount: newAmount,
      rewardDebt: this.calculateDebt(newAmount),
    }
    this.stakes(Txn.sender).value = clone(updated)

    this.totalStaked.value = this.totalStaked.value - amount

    // Send ALGO back
    itxn
      .payment({
        receiver: Txn.sender,
        amount: amount,
        fee: Uint64(0),
      })
      .submit()
  }

  public claimRewards(): void {
    assert(this.stakes(Txn.sender).exists, 'No stake found')
    const stake = clone(this.stakes(Txn.sender).value)

    const pending: uint64 = this.calculatePending(stake.amount, stake.rewardDebt)
    assert(pending > Uint64(0), 'No rewards to claim')

    this.sendReward(pending)

    // Update reward debt
    const updated: StakeInfo = {
      amount: stake.amount,
      rewardDebt: this.calculateDebt(stake.amount),
    }
    this.stakes(Txn.sender).value = clone(updated)
  }

  public addRewards(payTxn: gtxn.PaymentTxn): void {
    assert(Txn.sender.bytes === this.admin.value, 'Only admin can add rewards')
    assert(payTxn.receiver === Global.currentApplicationAddress, 'Payment must be to app')
    assert(this.totalStaked.value > Uint64(0), 'No stakers yet')

    const rewardIncrement: uint64 = (payTxn.amount * SCALE) / this.totalStaked.value
    this.rewardPerShare.value = this.rewardPerShare.value + rewardIncrement
    this.totalRewards.value = this.totalRewards.value + payTxn.amount
  }

  @readonly
  public getStakeInfo(account: Account): StakeInfo {
    assert(this.stakes(account).exists, 'No stake found')
    return clone(this.stakes(account).value)
  }

  @readonly
  public getPendingRewards(account: Account): uint64 {
    const stakeBox = this.stakes(account)
    if (!stakeBox.exists) {
      return Uint64(0)
    }
    const stake = clone(stakeBox.value)
    return this.calculatePending(stake.amount, stake.rewardDebt)
  }

  @readonly
  public getPoolInfo(): PoolInfo {
    return {
      totalStaked: this.totalStaked.value,
      rewardPerShare: this.rewardPerShare.value,
      totalRewards: this.totalRewards.value,
    }
  }
}

type PoolInfo = {
  totalStaked: uint64
  rewardPerShare: uint64
  totalRewards: uint64
}
