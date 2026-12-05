import { createPublicClient, http, erc20Abi, parseUnits, formatEther } from 'viem'
import { optimism } from 'viem/chains'
import { publicActionsL2 } from 'viem/op-stack'

const client = createPublicClient({ chain: optimism, transport: http() }).extend(publicActionsL2())

const USDC = '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85'
const HOLDER = process.env.OP_HOLDER
const RECIPIENT = process.env.OP_RECIPIENT

const tx = {
  address: USDC,
  abi: erc20Abi,
  functionName: 'transfer',
  args: [RECIPIENT, parseUnits('100', 6)],
  account: HOLDER,
}

const gas = await client.estimateContractGas(tx)
const gasPrice = await client.getGasPrice()
const l2Fee = gas * gasPrice
const l1Fee = await client.estimateContractL1Fee(tx)

console.log('L2 execution fee (ETH):', formatEther(l2Fee))
console.log('L1 data fee (ETH):     ', formatEther(l1Fee))
console.log('Total (ETH):           ', formatEther(l2Fee + l1Fee))