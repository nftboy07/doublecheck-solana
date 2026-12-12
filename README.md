# DoubleCheck — Solana Token Safety in Plain English

**Track:** CoinGecko Long Tail — Consumer Apps with CoinGecko Data
**Tagline:** Before you buy, check it twice.
**Deadline:** 15 Dec 2026, 23:59 UTC (Superteam Earn submission)

## What it does

DoubleCheck answers the question every Solana newcomer asks before a swap:
“What could go wrong if I buy this token?”

Paste a Solana mint address and DoubleCheck:

1. pulls CoinGecko's market and indexed-security view of the token
   (price, liquidity, pool age and activity, GT Score, holder
   concentration, indexed mint/freeze authority, honeypot flag);
2. reads the token's **live Solana mint account** directly over JSON-RPC
   (supply, decimals, mint authority, freeze authority);
3. **compares the two sources.** If CoinGecko and the chain disagree
   about who can mint or freeze, the disagreement becomes the headline
   and the score is capped — no single green tick is trusted on its own;
4. explains every signal in plain English as an evidence card, and
   produces a 0–100 risk-signal score with a cautious verdict;
5. optionally takes a wallet public key (typed, or filled read-only via
   Phantom `connect()`) and reports whether that wallet already holds
   the token — and whether any of its token accounts is **frozen**.

The result can be copied as a plain-text report, the way newcomers
actually ask a friend “does this look safe?”.

**Built during the hackathon:** DoubleCheck is a new project built from
scratch during the CoinGecko Long Tail hackathon window in December
2026. It is not a feature added to an existing project.

## How the CoinGecko API is core

CoinGecko is the market and indexed-security layer. Without it there is
no trading picture and no independent second source — the two-source
comparison that defines DoubleCheck cannot happen.

| Endpoint | Used for |
|---|---|
| `GET /onchain/networks/solana/tokens/{mint}?include=top_pools` | Price, FDV, market cap, 24h volume/change, total pool reserves, leading pool age and buy/sell activity |
| `GET /onchain/networks/solana/tokens/{mint}/info` | GT Score, holder count and distribution, mint authority, freeze authority, honeypot flag |
| `GET /onchain/networks/solana/tokens/{mint}/top_holders` | Exact top-holder percentages when an Analyst-or-higher key is configured |

Client support:

- Demo keys at `https://api.coingecko.com/api/v3` (`x-cg-demo-api-key`)
- Analyst/Lite/Pro keys at `https://pro-api.coingecko.com/api/v3` (`x-cg-pro-api-key`)
- A keyless GeckoTerminal public onchain fallback
  (`api.geckoterminal.com/api/v2`) so the full flow runs before a key is
  configured. Verified live on 8 Dec 2026 (see “Live verification”).
  The keyless routes are rate-limited, so the Analyst key is the
  intended judging configuration.

Market & onchain data powered by CoinGecko API.

## How Solana is used

DoubleCheck reads Solana directly instead of trusting only an indexer:

| RPC method | Purpose |
|---|---|
| `getAccountInfo` (`jsonParsed`) | Live mint supply, decimals, mint authority, freeze authority, token program |
| `getTokenLargestAccounts` | Independent holder-concentration cross-check (soft-fails to empty on the rate-limited public RPC; use a dedicated RPC endpoint in production) |
| `getTokenAccountsByOwner` | The supplied wallet's accounts for the mint across SPL Token and Token-2022, with balance and frozen state |

Phantom is used in the browser only for `connect()` to obtain the
public key. The app never requests a signature, seed phrase or private
key, and never executes swaps.

## What the score means

The 0–100 score is a transparent risk-signal summary — not investment
advice, not a guarantee. Every deduction is shown as its own evidence
card:

- live mint authority −25, live freeze authority −20;
- GT Score, thin liquidity, concentrated holders, very new pool and
  sell-heavy activity deduct smaller amounts;
- a CoinGecko ↔ Solana authority disagreement caps the score at 49;
- a CoinGecko honeypot flag caps the score at 25;
- a frozen user token account forces the score to 0.

## Live verification (8 Dec 2026)

Run in `APP_MODE=live` with no API key configured (public fallback) and
the public Solana RPC. Raw JSON responses are in `evidence/`.

| Check | Result |
|---|---|
| BONK (`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`) | HTTP 200. Price $0.00000194, market cap ≈ $171.1M, liquidity ≈ $1.30M, GT Score 56.9, top-10 holders 41.1%. Live mint: no mint/freeze authority — sources agree. **Score 70 — “Proceed carefully”** (−18 GT Score, −12 holder concentration). |
| USDC (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`) | HTTP 200. Live mint read shows mint authority and freeze authority present (the issuer retains both). **Score 35 — “Avoid or stop”** (−25 mint authority, −20 freeze authority, −12 holder concentration, −8 pool age). A deliberate contrast: DoubleCheck reports authority risk even on a famous token, in plain English, instead of waving it through. |
| BONK + wallet | HTTP 200. Wallet path exercised live over `getTokenAccountsByOwner` (both token programs): account found, balance 64,069.79 BONK, state `initialized`, not frozen; wallet-frozen check passed. |
| Unit tests | `npm test` — 4/4 pass (clean score, live-authority deductions, disagreement cap, frozen-wallet override). |
| Keyless CoinGecko API | Direct call without a key returns HTTP 401 (“Requests without API key are not allowed for this endpoint”) — the key is genuinely required for the primary path, which is why the fallback exists and why the Analyst key is claimed for judging. |
| Public Solana RPC | `getTokenLargestAccounts` is rate-limited (HTTP 429) on the free public endpoint; the app soft-fails that one cross-check and still completes. A dedicated RPC URL is recommended for deployment (see DEPLOY-GUIDE.md). |

## Run locally

Requirements: Node.js 20+. Zero dependencies — nothing to install.

Demo mode (labelled sample data, full UI + scoring flow):

```bash
cd app
APP_MODE=demo PORT=4173 npm run dev
# open http://127.0.0.1:4173
```

Live mode:

```bash
cd app
cp .env.example .env   # set APP_MODE=live; add the CoinGecko key; never commit .env
set -a; source .env; set +a
npm start
```

Tests: `npm test`

API: `GET /api/health` · `GET /api/check?mint=<MINT>&wallet=<OPTIONAL_PUBLIC_KEY>`

## Project structure

```text
app/server.mjs        HTTP server and /api/check aggregation
app/lib/coingecko.mjs CoinGecko client + GeckoTerminal fallback + normalization
app/lib/solana.mjs    Solana JSON-RPC reads and address validation
app/lib/scoring.mjs   Transparent scoring rules and evidence checks
app/lib/demo-data.mjs Clearly labelled offline demo snapshot
app/public/           Responsive frontend (no build step)
app/test/             Node test suite
```

## Submission fields

- **Project name:** DoubleCheck — Solana Token Safety in Plain English
- **Track:** Consumer Apps with CoinGecko Data
- **CoinGecko API is core because:** it supplies the price, liquidity,
  pool, GT Score, holder and indexed-authority data that drive the
  verdict and are cross-checked against the live Solana mint.
- **Solana is used by:** reading the live mint account and largest
  accounts over JSON-RPC, reading a user's token accounts for the mint,
  and a read-only Phantom public-key connection.
- **Public GitHub repository:** ⬜ PLACEHOLDER — fill at push time (DEPLOY-SESSION.md step e)
- **Live deployment URL:** ⬜ PLACEHOLDER — fill at deploy time (DEPLOY-SESSION.md step e)
- **Demo video:** ⬜ PLACEHOLDER — fill after recording (see submission/DEMO-VIDEO-SCRIPT.md)
- **Team X handles:** supplied accurately in the Superteam Earn form
  only; none are fabricated here.

## Security and limits

- API keys stay server-side; never sent to the browser, never committed.
- Wallet support is read-only and public-key-only.
- No swaps, no financial advice; the score is a risk-signal summary.
- CoinGecko holder/GT data can lag or be incomplete; the UI labels its
  sources and shows unknowns instead of inventing values.
