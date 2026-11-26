import express from 'express'
import { createPublicClient, http, formatEther } from 'viem'
import { polygon, mainnet } from 'viem/chains'

const GAS_USED = 65000n

async function getFee(chain) {
  const client = createPublicClient({ chain, transport: http() })

  const gasPrice = await client.getGasPrice()
  const feeWei = gasPrice * GAS_USED 
  return Number(formatEther(feeWei))
}

async function getPrices() {
    const url ='https://api.coingecko.com/api/v3/simple/price?ids=polygon-ecosystem-token&vs_currencies=usd,ngn' 
    const response = await fetch(url)
    const data = await response.json()
    return data['polygon-ecosystem-token']
}
const app = express()

app.get('/', (req, res) => {
  res.json({ message: 'hello' })
})

app.get('/fees', async (req, res) => {
  const polygonFee = await getFee(polygon)
  const polPrice = await getPrices()
  res.json({ network: 'Polygon', fee: polygonFee, token: 'POL', usd: polygonFee * polPrice.usd, ngn: polygonFee * polPrice.ngn })
})

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000')
})