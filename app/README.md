# DoubleCheck — Solana Token Safety in Plain English

**Track:** Long Tail: Consumer Apps with CoinGecko Data

**Tagline:** Before you buy, check it twice.

DoubleCheck helps a newcomer answer a simple question: “What could go wrong if I buy this Solana token?” Paste a mint address and the app compares CoinGecko's market/security view with the token's live Solana mint account. It explains liquidity, holder concentration, pool age, mint authority and freeze authority in plain English. If the two sources disagree, DoubleCheck makes the disagreement the headline and caps the score.

An optional wallet public key makes the result personal: DoubleCheck reads that wallet's token accounts for the mint and reports the balance and whether an account is frozen. Phantom can be connected read-only to fill the public key; the app never asks for a signature, seed phrase or private key.

## Built during the hackathon

**Declaration:** DoubleCheck is a new project built from scratch during the CoinGecko Long Tail hackathon window in December 2026. It is not a new feature added to an existing project.

## How CoinGecko API is core

CoinGecko is the market and indexed-security layer. Without it, DoubleCheck cannot produce the trading picture or the independent indexed view used in the two-source comparison.

Server-side calls:

| Endpoint | What DoubleCheck uses it for |
|---|---|
| `GET /onchain/networks/solana/tokens/{mint}?include=top_pools` | Price, FDV, market cap, 24-hour volume and change, total pool reserves, and the leading pool's age and buy/sell activity. |
| `GET /onchain/networks/solana/tokens/{mint}/info` | GT Score, holder count and distribution, mint authority, freeze authority and honeypot flag. |
| `GET /onchain/networks/solana/tokens/{mint}/top_holders` | Exact top-holder percentages when an Analyst-or-higher key is configured. |

The client supports:

- Demo keys at `https://api.coingecko.com/api/v3` using `x-cg-demo-api-key`;
- Analyst/Lite/Pro keys at `https://pro-api.coingecko.com/api/v3` using `x-cg-pro-api-key`;
- an optional CoinGecko/GeckoTerminal public onchain fallback so a judge can run the interface before a key is configured.

Market & onchain data powered by CoinGecko API.

## How Solana is used

DoubleCheck reads Solana directly rather than relying only on an indexer:

| RPC method | Purpose |
|---|---|
| `getAccountInfo` (`jsonParsed`) | Reads the live mint's supply, decimals, mint authority, freeze authority and token program. |
| `getTokenLargestAccounts` | Provides an independent largest-account cross-check. |
| `getTokenAccountsByOwner` | When a wallet is supplied, finds that wallet's accounts for the mint across the SPL Token and Token-2022 programs and checks balance/state. |

The browser's Phantom integration calls only `connect()` to obtain a public key. There are no transaction-signing flows.

## What the score means

The 0–100 score is a transparent risk-signal summary, not investment advice and not a guarantee:

- live mint authority and freeze authority deduct heavily;
- low GT Score, thin liquidity, concentrated holders, a very new pool and sell-heavy activity deduct smaller amounts;
- a CoinGecko/Solana authority disagreement caps the score at 49;
- a frozen user token account forces the score to 0;
- a CoinGecko honeypot flag caps the score at 25.

Every deduction is shown as a separate evidence card in the UI.

## Run locally

Requirements: Node.js 20 or newer. There are no package dependencies to install.

### Demo mode

Demo mode uses clearly labelled sample data so the complete UI and scoring flow can be verified without an API key:

```bash
cd app
APP_MODE=demo PORT=4173 npm run dev
```

Open <http://127.0.0.1:4173>.

### Live mode

Create a local environment file from `.env.example`, then replace the placeholder with the hackathon Analyst key outside version control:

```bash
cp .env.example .env
# Edit .env: APP_MODE=live and COINGECKO_KEY_TYPE=pro
# COINGECKO_API_KEY must remain local and must never be committed.
set -a; source .env; set +a
npm start
```

The example file intentionally contains `DEMO_KEY_PLACEHOLDER`, not a real credential.

### Tests

```bash
npm test
```

The tests cover clean scoring, live-authority deductions, the source-disagreement cap and the frozen-wallet override.

## Project structure

```text
server.mjs          HTTP server and /api/check aggregation
lib/coingecko.mjs   CoinGecko client and response normalization
lib/solana.mjs      Solana JSON-RPC reads and address validation
lib/scoring.mjs     Transparent scoring rules and evidence checks
lib/demo-data.mjs   Clearly labelled offline demo snapshot
public/             Responsive frontend
test/               Node test suite
```

## API

Health:

```http
GET /api/health
```

Token check:

```http
GET /api/check?mint=<SOLANA_MINT>&wallet=<OPTIONAL_WALLET_PUBLIC_KEY>
```

The response contains the normalized CoinGecko token view, Solana mint state, optional wallet state, score, verdict and every evidence check.

## Submission fields

- **Project name:** DoubleCheck — Solana Token Safety in Plain English
- **Track:** Consumer Apps with CoinGecko Data
- **CoinGecko API is core because:** it supplies the price, liquidity, pool, GT Score, holder and indexed authority data that drive the verdict and are cross-checked against Solana.
- **Solana is used by:** reading the live mint account and largest accounts over JSON-RPC, optionally reading a user's token accounts, and offering a read-only Phantom public-key connection.
- **Public GitHub repository:** to be added by the submission lane after push.
- **Demo video:** to be recorded by the submission lane; maximum 3 minutes.
- **Team X handles:** to be supplied accurately in the Superteam Earn form; none are fabricated in this repository.

## Demo script (under 3 minutes)

1. **0:00–0:25 — Problem:** A green price chart does not reveal whether supply can be minted or accounts frozen.
2. **0:25–1:20 — Clean check:** Paste BONK or USDC and show the score, market snapshot and matching authority views.
3. **1:20–2:15 — Risk check:** Paste a newer low-liquidity mint and show the evidence cards and score deductions.
4. **2:15–2:45 — Personal check:** Add a wallet public key and show its balance/frozen state.
5. **2:45–3:00 — Close:** Copy the report and repeat the rule: “If the sources disagree, do not rely on one green tick.”

## Security and limits

- API keys stay server-side and are never sent to the browser.
- Wallet support is read-only and public-key-only.
- The app does not execute swaps or provide financial advice.
- CoinGecko holder and GT data can lag or be incomplete; the UI labels its sources and shows unknowns instead of inventing values.
