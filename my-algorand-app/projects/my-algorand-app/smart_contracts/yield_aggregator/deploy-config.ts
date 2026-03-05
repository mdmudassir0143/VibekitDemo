import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { YieldAggregatorFactory } from '../artifacts/yield_aggregator/YieldAggregatorClient'

export async function deploy() {
  console.log('=== Deploying YieldAggregator ===')

  const algorand = AlgorandClient.fromEnvironment()
  const deployer = await algorand.account.fromEnvironment('DEPLOYER')

  const factory = algorand.client.getTypedAppFactory(YieldAggregatorFactory, {
    defaultSender: deployer.addr,
  })

  const { appClient, result } = await factory.deploy({ onUpdate: 'append', onSchemaBreak: 'append' })

  // Fund app account for box MBR and inner transaction fees
  if (['create', 'replace'].includes(result.operationPerformed)) {
    await algorand.send.payment({
      amount: (10).algo(),
      sender: deployer.addr,
      receiver: appClient.appAddress,
    })
    console.log(`Funded app account ${appClient.appAddress} with 10 ALGO`)
  }

  console.log(`YieldAggregator deployed with appId: ${appClient.appClient.appId}`)
}
