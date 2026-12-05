# Feeline API

Live API for comparing what it costs to send USDC across five networks: Ethereum, Base, Arbitrum, Optimism and Polygon. Fees are returned in the network's gas token, in US dollars and in Nigerian naira.

**Live:** https://api.feeline.charlesonuoha.xyz/fees
**Frontend:** https://feeline.charlesonuoha.xyz

## Example response

```json
[
  {
    "network": "Base",
    "token": "ETH",
    "fee": 0.000000378,
    "usd": 0.00059,
    "ngn": 0.80,
    "existing": { "fee": 0.000000273, "usd": 0.00042, "ngn": 0.58 }
  }
]
```

- Top-level `fee` / `usd` / `ngn`: sending to a wallet that has **never held USDC**.
- `existing`: sending to a wallet that **already holds USDC**.

## How it works

1. Reads the live gas price from each network's RPC with [viem](https://viem.sh).
2. Multiplies it by gas amounts **measured from real USDC transfers** (see below).
3. Converts the fee from the gas token (ETH or POL) to USD and NGN using CoinGecko prices.

All network calls run in parallel with `Promise.all`, which cut response time by about 40%.

## What I measured

Using `estimateContractGas` against the real USDC contract (scripts in `/scripts`):

| Scenario | Gas |
|---|---|
| 100 USDC → wallet that has never held USDC | 63,066 |
| 100,000 USDC → same kind of wallet | 63,090 |
| 100 USDC → wallet that already holds USDC | 45,528 |

- **The amount doesn't change the fee.** Sending 1,000× more cost the same.
- **New recipients cost about 40% more,** because the token contract has to create a new balance entry, which is one of the most expensive operations on Ethereum.
- **The Ethereum data cost on L2s is small but real:** about 1.4% of the total on Base and about 10% on Optimism, measured with viem's OP Stack `estimateContractL1Fee`. It doesn't change which network is cheapest.

## Engineering notes

- **Caching:** CoinGecko prices are cached in memory for 60 seconds. One upstream call now serves every request in that window, which fixed the `429 Too Many Requests` errors. On Vercel's serverless runtime the cache is per-instance and best-effort; a shared cache (e.g. Redis) would be the next step under real traffic.
- **Error handling:** upstream failures return `502` with a clean JSON error. CoinGecko responses are checked with `response.ok`, so a `404` or `429` surfaces as itself instead of breaking later on the wrong line.
- **Adding a network** is one entry in the `NETWORKS` list.
- **Additive API changes:** new fields are added without removing old ones, so existing clients keep working.

## Known limitations

- Gas amounts are measured on Ethereum USDC and applied to every network. They're close, not exact, per chain.
- L2 figures (Base, Arbitrum, Optimism) show execution cost; the Ethereum data cost isn't added yet.
- Shows the base cost of a normal transfer. Senders who add a priority tip pay more.
- USDC only.

## What's next

- **Tron**, where most USDT moves in Nigeria (non-EVM, different fee model).
- **USDT**, with per-token gas measured on each chain.
- Adding the L1 data fee to Base and Optimism in the API.
- The fuller picture of what sending actually costs: exchange withdrawal fees and naira on/off-ramp rates.

## Run locally

Requires Node 22 (see `.nvmrc`).

```bash
npm install
node --watch server.js
```

Open http://localhost:3000/fees.

### Measurement scripts

Wallet addresses are read from a git-ignored `.env` file (`ETH_HOLDER`, `ETH_RECIPIENT`, `OP_HOLDER`, `OP_RECIPIENT`):

```bash
node --env-file=.env scripts/estimate.js
node --env-file=.env scripts/estimate-optimism.js
```

## Stack

Node.js, Express 5, viem, CoinGecko API, deployed on Vercel.

---

Built by [Charles Onuoha](https://charlesonuoha.xyz)
