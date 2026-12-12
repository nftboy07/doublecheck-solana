# DoubleCheck — demo video script (≤ 3 minutes)

Target length: **2:45–2:55**. Record against the **live deployment**
(Analyst key configured). If the key is not configured yet, the public
fallback still returns live data — the on-screen “sources” line will
say so, which is itself a talking point about honest labelling.

Pre-flight (before recording):

- Deployment open in the browser, homepage loaded, font size readable.
- Three tabs/text snippets ready to paste:
  - BONK mint: `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`
  - USDC mint: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
  - A wallet public key that holds BONK (use your own test wallet).
- Expected live results (verified 8 Dec 2026; numbers drift, the story
  doesn't): BONK ≈ 70 “Proceed carefully”; USDC = 35 “Avoid or stop”
  because the issuer keeps mint + freeze authority.

## Shot list

| # | Time | On screen | Narration / action |
|---|---|---|---|
| 1 | 0:00–0:25 | Homepage. Cursor rests on the mint field. | “A green chart tells you the price. It doesn't tell you whether someone can still print more of the token — or freeze your account. That's the check newcomers actually need, and no single website should be trusted to make it.” |
| 2 | 0:25–0:45 | Paste the BONK mint. Click **Run DoubleCheck**. | “DoubleCheck asks two independent sources the same questions: CoinGecko's market and security view — and the token's live mint account on Solana itself.” |
| 3 | 0:45–1:20 | Result loads. Slow scroll: score 70, then the evidence cards. | “BONK scores 70 — proceed carefully. Both sources agree: no mint authority, no freeze authority. The deductions are shown, not hidden: GT Score 57 costs 18 points, and the top ten holders hold about 41 percent — that costs 12. Every point is explained.” |
| 4 | 1:20–1:35 | Point at the “sources” line on the result. | “And the app labels where every number came from. If a source didn't publish a value, DoubleCheck says unknown — it never invents one.” |
| 5 | 1:35–2:10 | New check: paste the USDC mint, run it. Score 35 appears. | “Now the surprise. USDC — a token everyone trusts — scores 35. Not because it's a scam: because its live mint account still has a mint authority and a freeze authority. The issuer can create supply and can freeze accounts. DoubleCheck doesn't wave famous tokens through; it shows you the power someone holds over your money, in plain English.” |
| 6 | 2:10–2:40 | Back to BONK. Paste the wallet public key (or connect Phantom read-only). Run. Wallet card appears. | “Add your own wallet and the check becomes personal: this wallet holds about 64 thousand BONK, the account is not frozen. If it were frozen, the score would drop to zero — because for that wallet, the token is unusable, whatever the market says.” |
| 7 | 2:40–2:55 | Click **Copy report**. Show the copied summary. End on the homepage tagline. | “One paste, one verdict, every reason shown — and a report you can send to a friend before they buy. Before you buy, check it twice. DoubleCheck.” |

## Production notes

- Record at 1080p, browser zoom ~125% so evidence cards are legible.
- No background music with lyrics; keep narration front.
- If a live number differs from the table above, narrate the number on
  screen — never the script's number.
- Do not show any API key, `.env` file, or wallet seed material. The
  Phantom beat is connect-only; if Phantom asks for anything beyond
  connect approval, cut and use the paste-a-key take instead.
- Hard cap 3:00 — if a take runs long, trim shot 4 first.
