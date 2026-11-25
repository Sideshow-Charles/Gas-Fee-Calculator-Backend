import { createPublicClient, http, formatGwei, formatEther } from 'viem'
import { polygon } from 'viem/chains'

// 1. Connect to Polygon
const client = createPublicClient({ chain: polygon, transport: http() })

// 2. Get the gas price and work out the fee in POL
const GAS_USED = 65000n
const gasPrice = await client.getGasPrice()
const feeWei = gasPrice * GAS_USED

console.log('gas price (gwei):', formatGwei(gasPrice))
console.log('fee (POL):', formatEther(feeWei))

// 3. Get the price of POL in dollars and naira
const res = await fetch(
  'https://api.coingecko.com/api/v3/simple/price?ids=polygon-ecosystem-token&vs_currencies=usd,ngn'
)
const prices = await res.json()

console.log('prices:', prices)

const polPrice = prices['polygon-ecosystem-token']
const feePol = Number(formatEther(feeWei)) // string → number

console.log('fee (USD):', feePol * polPrice.usd)
console.log('fee (NGN):', feePol * polPrice.ngn)

const ngn = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 })

console.log(ngn.format(feePol * polPrice.ngn))
console.log(usd.format(feePol * polPrice.usd))