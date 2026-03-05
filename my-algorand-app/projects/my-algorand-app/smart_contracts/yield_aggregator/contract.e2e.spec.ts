import { Config } from '@algorandfoundation/algokit-utils'
import { registerDebugEventHandlers } from '@algorandfoundation/algokit-utils-debug'
import { algorandFixture } from '@algorandfoundation/algokit-utils/testing'
import { Address } from 'algosdk'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { YieldAggregatorFactory } from '../artifacts/yield_aggregator/YieldAggregatorClient'

describe('YieldAggregator contract', () => {
  const localnet = algorandFixture()

  beforeAll(() => {
    Config.configure({ debug: true })
    registerDebugEventHandlers()
  })
  beforeEach(localnet.newScope)

  const deploy = async (account: Address) => {
    const factory = localnet.algorand.client.getTypedAppFactory(YieldAggregatorFactory, {
      defaultSender: account,
    })
    const { appClient } = await factory.deploy({
      onUpdate: 'append',
      onSchemaBreak: 'append',
    })
    // Fund app for box MBR and inner txns
    await localnet.algorand.send.payment({
      amount: (2).algo(),
      sender: account,
      receiver: appClient.appAddress,
    })
    return { client: appClient }
  }

  test('deposit ALGO', async () => {
    const { testAccount } = localnet.context
    const { client } = await deploy(testAccount)

    await client.send.deposit({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (2).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    const poolInfo = await client.getPoolInfo()
    expect(poolInfo?.totalStaked).toBe(2_000_000n)
  })

  test('deposit and withdraw', async () => {
    const { testAccount } = localnet.context
    const { client } = await deploy(testAccount)

    // Deposit
    await client.send.deposit({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (3).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // Withdraw 1 ALGO
    await client.send.withdraw({
      args: { amount: 1_000_000n },
      extraFee: (1).algo(),
      populateAppCallResources: true,
    })

    const poolInfo = await client.getPoolInfo()
    expect(poolInfo?.totalStaked).toBe(2_000_000n)
  })

  test('add rewards and claim', async () => {
    const { testAccount } = localnet.context
    const { client } = await deploy(testAccount)

    // Deposit 2 ALGO
    await client.send.deposit({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (2).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // Admin adds 1 ALGO rewards
    await client.send.addRewards({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (1).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // Check pending rewards
    const pending = await client.send.getPendingRewards({
      args: { account: testAccount.toString() },
      populateAppCallResources: true,
    })
    expect(pending.return).toBe(1_000_000n) // 1 ALGO reward

    // Claim rewards
    await client.send.claimRewards({
      args: {},
      extraFee: (1).algo(),
      populateAppCallResources: true,
    })

    // Pending should be 0 after claim
    const pendingAfter = await client.send.getPendingRewards({
      args: { account: testAccount.toString() },
      populateAppCallResources: true,
    })
    expect(pendingAfter.return).toBe(0n)
  })

  test('only admin can add rewards', async () => {
    const { testAccount } = localnet.context
    const { client } = await deploy(testAccount)

    // Deposit first so totalStaked > 0
    await client.send.deposit({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (1).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // Create a non-admin account and fund it
    const nonAdmin = await localnet.algorand.account.random()
    await localnet.algorand.send.payment({
      sender: testAccount,
      receiver: nonAdmin.addr,
      amount: (2).algo(),
    })

    // Non-admin tries to add rewards - should fail
    const nonAdminFactory = localnet.algorand.client.getTypedAppFactory(YieldAggregatorFactory, {
      defaultSender: nonAdmin.addr,
    })
    const nonAdminClient = nonAdminFactory.getAppClientById({ appId: client.appClient.appId, defaultSender: nonAdmin.addr })

    await expect(
      nonAdminClient.send.addRewards({
        args: {
          payTxn: await localnet.algorand.createTransaction.payment({
            sender: nonAdmin.addr,
            receiver: client.appAddress,
            amount: (1).algo(),
          }),
        },
        populateAppCallResources: true,
      })
    ).rejects.toThrow()
  })

  test('multi-user staking', async () => {
    const { testAccount } = localnet.context
    const { client } = await deploy(testAccount)

    // Create second user and fund
    const user2 = await localnet.algorand.account.random()
    await localnet.algorand.send.payment({
      sender: testAccount,
      receiver: user2.addr,
      amount: (3).algo(),
    })

    const user2Factory = localnet.algorand.client.getTypedAppFactory(YieldAggregatorFactory, {
      defaultSender: user2.addr,
    })
    const user2Client = user2Factory.getAppClientById({ appId: client.appClient.appId, defaultSender: user2.addr })

    // User 1 deposits 2 ALGO
    await client.send.deposit({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (2).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // User 2 deposits 2 ALGO
    await user2Client.send.deposit({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: user2.addr,
          receiver: client.appAddress,
          amount: (2).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // Admin adds 2 ALGO rewards
    await client.send.addRewards({
      args: {
        payTxn: await localnet.algorand.createTransaction.payment({
          sender: testAccount,
          receiver: client.appAddress,
          amount: (2).algo(),
        }),
      },
      populateAppCallResources: true,
    })

    // Each user should have 1 ALGO pending (50/50 split)
    const pending1 = await client.send.getPendingRewards({
      args: { account: testAccount.toString() },
      populateAppCallResources: true,
    })
    const pending2 = await client.send.getPendingRewards({
      args: { account: user2.addr.toString() },
      populateAppCallResources: true,
    })

    expect(pending1.return).toBe(1_000_000n)
    expect(pending2.return).toBe(1_000_000n)

    // Pool info should show 4 ALGO total staked
    const poolInfo = await client.getPoolInfo()
    expect(poolInfo?.totalStaked).toBe(4_000_000n)
    expect(poolInfo?.totalRewards).toBe(2_000_000n)
  })
})
