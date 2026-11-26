import { createPublicClient, http, formatEther } from 'viem'
import { polygon, mainnet } from 'viem/chains'

const GAS_USED = 65000n

async function getFee(chain) {
  const client = createPublicClient({ chain, transport: http() })

  const gasPrice = await client.getGasPrice()
  const feeWei = gasPrice * GAS_USED 
  return Number(formatEther(feeWei))
}

const polygonFee = await getFee(polygon)
const ethereumFee = await getFee(mainnet)

const res = await fetch(
  'https://api.coingecko.com/api/v3/simple/price?ids=polygon-ecosystem-token,ethereum&vs_currencies=usd,ngn'
)
const prices = await res.json()
const polPrice = prices['polygon-ecosystem-token']
const ethPrice = prices.ethereum

const ngn = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 4,
})

console.log('Polygon:', ngn.format(polygonFee * polPrice.ngn), usd.format(polygonFee * polPrice.usd))
console.log('Ethereum:', ngn.format(ethereumFee * ethPrice.ngn), usd.format(ethereumFee * ethPrice.usd))