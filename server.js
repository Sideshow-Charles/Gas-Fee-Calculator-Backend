import cors from 'cors'
import express from 'express'
import { createPublicClient, http, formatEther } from 'viem'
import { polygon, mainnet, base } from 'viem/chains'

const GAS_USED = 65000n

async function getFee(chain) {
    const client = createPublicClient({ chain, transport: http() })

    const gasPrice = await client.getGasPrice()
    const feeWei = gasPrice * GAS_USED
    return Number(formatEther(feeWei))
}

let cachedPrices = null
let cachedAt = 0
const CACHE_MS = 60_000
async function getPrices() {
    if (cachedPrices && Date.now() - cachedAt < CACHE_MS) {
        console.log('cache hit')
        return cachedPrices
    }
    const url = 'https://api.coingecko.com/api/v3/simple/price?ids=polygon-ecosystem-token,ethereum&vs_currencies=usd,ngn'
    const response = await fetch(url)
    if (!response.ok) {
        throw new Error(`CoinGecko responded with ${response.status}`)
    }
    const data = await response.json()
    cachedPrices = data
    cachedAt = Date.now()
    console.log('fetched from CoinGecko')
    return data
}
const app = express()
app.use(cors())

app.get('/', (req, res) => {
    res.json({ message: 'hello' })
})

app.get('/fees', async (req, res) => {
    try {
        const [polygonFee, ethereumFee, baseFee, prices] = await Promise.all([
            getFee(polygon),
            getFee(mainnet),
            getFee(base),
            getPrices(),
        ])

        const polPrice = prices['polygon-ecosystem-token']
        const ethPrice = prices.ethereum
        res.json([
            { network: 'Polygon', fee: polygonFee, token: 'POL', usd: polygonFee * polPrice.usd, ngn: polygonFee * polPrice.ngn, },
            { network: 'Ethereum', fee: ethereumFee, token: 'ETH', usd: ethereumFee * ethPrice.usd, ngn: ethereumFee * ethPrice.ngn },
            { network: 'Base', fee: baseFee, token: 'ETH', usd: baseFee * ethPrice.usd, ngn: baseFee * ethPrice.ngn},
            

        ])
    } catch (error) {
        console.error(error)
        res.status(502).json({ error: 'Could not fetch fees. Try again shortly.' })
    }
})

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
})
export default app