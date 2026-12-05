import { createPublicClient, http, erc20Abi, parseUnits } from 'viem'
import { mainnet } from 'viem/chains'
import { generatePrivateKey, privateKeyToAddress } from 'viem/accounts'

const client = createPublicClient({ chain: mainnet, transport: http() })

const USDC = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'
const HOLDER = process.env.ETH_HOLDER

const RECIPIENT = process.env.ETH_RECIPIENT || privateKeyToAddress(generatePrivateKey())

const gas = await client.estimateContractGas({
  address: USDC,
  abi: erc20Abi,
  functionName: 'transfer',
  args: [RECIPIENT, parseUnits('100', 6)],
  account: HOLDER,
})

console.log('USDC transfer gas:', gas)