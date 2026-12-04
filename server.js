import cors from 'cors'
import express from 'express'
import { createPublicClient, http, formatEther } from 'viem'
import { polygon, mainnet, base, arbitrum, optimism } from 'viem/chains'

const GAS = {
    newWallet: 63_066n,
    existingWallet: 45_528n,
}

async function getGasPrice(chain) {
    const client = createPublicClient({ chain, transport: http() })
    return client.getGasPrice()
}

function toFee(gasPrice, gasUsed) {
    return Number(formatEther(gasPrice * gasUsed))
}

const NETWORKS = [
    { name: 'Polygon', chain: polygon, token: 'POL', priceId: 'polygon-ecosystem-token' },
    { name: 'Ethereum', chain: mainnet, token: 'ETH', priceId: 'ethereum' },
    { name: 'Base', chain: base, token: 'ETH', priceId: 'ethereum' },
    { name: 'Arbitrum', chain: arbitrum, token: 'ETH', priceId: 'ethereum' },
    { name: 'Optimism', chain: optimism, token: 'ETH', priceId: 'ethereum' },
]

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
        const [prices, ...gasPrices] = await Promise.all([
            getPrices(),
            ...NETWORKS.map((n) => getGasPrice(n.chain)),
        ])

        res.json(
            NETWORKS.map((n, i) => {
                const price = prices[n.priceId]
                const feeNew = toFee(gasPrices[i], GAS.newWallet)
                const feeExisting = toFee(gasPrices[i], GAS.existingWallet)

                return {
                    network: n.name,
                    token: n.token,
                    fee: feeNew,
                    usd: feeNew * price.usd,
                    ngn: feeNew * price.ngn,
                    existing: {
                        fee: feeExisting,
                        usd: feeExisting * price.usd,
                        ngn: feeExisting * price.ngn,
                    },
                }
            })
        )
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