# DoubleCheck — deploy guide (public HTTPS)

The app is a zero-dependency Node.js 20+ service (`app/server.mjs`). It
listens on `127.0.0.1:$PORT` and serves both the API and the static
frontend from the same process. Any host that runs Node and gives a
public HTTPS URL works; pick ONE of the routes below.

## Environment variables (set in the host's dashboard — never in git)

| Variable | Value for judging deployment |
|---|---|
| `APP_MODE` | `live` |
| `PORT` | provided by the host (the app reads `process.env.PORT`) |
| `COINGECKO_KEY_TYPE` | `pro` for the hackathon Analyst key (`demo` for a Demo key) |
| `COINGECKO_API_KEY` | the claimed Analyst key — **secret, set only in the host env** |
| `COINGECKO_PUBLIC_FALLBACK` | `true` (keeps checks working if the keyed API rate-limits) |
| `SOLANA_RPC_URL` | a dedicated RPC endpoint (Helius / Triton / QuickNode free tier is fine). The default public RPC works but rate-limits `getTokenLargestAccounts` (verified 429 on 8 Dec 2026), which disables that one cross-check. |

## Route A — Render (free web service, simplest HTTPS)

1. Push `app/` as the repo root (or set Root Directory to `app`).
2. New → Web Service → build command: *(none — no dependencies)*,
   start command: `node server.mjs`.
3. Add the environment variables above.
4. Deploy; Render issues `https://<name>.onrender.com`.
5. Run the smoke tests below against that URL.

## Route B — Railway / Fly.io (same shape)

- Railway: new project from the repo, start command `node server.mjs`,
  set env vars, generate a public domain.
- Fly.io: `fly launch` in `app/` (accept a Node app, internal port =
  `PORT`), `fly secrets set COINGECKO_API_KEY=... ` etc., `fly deploy`.
  Gives `https://<app>.fly.dev`.

## Route C — Any VPS (full control)

```bash
# on the box (Node 20+ installed)
git clone <repo> && cd <repo>/app
cat > /etc/doublecheck.env <<'EOF'
APP_MODE=live
PORT=4173
COINGECKO_KEY_TYPE=pro
COINGECKO_API_KEY=<Analyst key>
COINGECKO_PUBLIC_FALLBACK=true
SOLANA_RPC_URL=<dedicated RPC URL>
EOF
chmod 600 /etc/doublecheck.env
# systemd unit: ExecStart=/usr/bin/node server.mjs, WorkingDirectory=<repo>/app,
# EnvironmentFile=/etc/doublecheck.env — then enable + start it.
```

Put Caddy (automatic HTTPS) in front:

```caddy
check.example.com {
    reverse_proxy 127.0.0.1:4173
}
```

Note: the app binds `127.0.0.1` only — on PaaS routes (A/B) the
platform's router expects the app on `0.0.0.0`. If the chosen host
cannot reach it, change the `server.listen` host in `server.mjs` from
`'127.0.0.1'` to `'0.0.0.0'` for the deployment branch — one line, no
other change. (On the VPS route, keep `127.0.0.1` + Caddy.)

## Smoke tests (run against the public URL, in this order)

```bash
BASE=https://<your-public-url>
curl $BASE/api/health
# → {"ok":true,"app":"DoubleCheck","mode":"live"}

curl "$BASE/api/check?mint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"
# BONK → HTTP 200, sources.coingecko = "CoinGecko pro API" (with key),
# score ≈ 70, verdict "Proceed carefully"

curl "$BASE/api/check?mint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
# USDC → HTTP 200, score 35, mint + freeze authority deductions shown

curl "$BASE/"
# → HTTP 200 homepage
```

Also open the homepage in a browser, run one check through the UI, and
confirm the evidence cards render and **Copy report** works.

## After deployment

1. Put the public URL into `submission/README.md` (“Live deployment
   URL”) and into the Superteam Earn form.
2. Record the demo video against this URL (DEMO-VIDEO-SCRIPT.md).
3. Keep the deployment awake through the judging window (free tiers
   may sleep — a cold start is acceptable, a dead URL is not).
