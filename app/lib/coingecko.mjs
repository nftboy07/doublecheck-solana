import { demoTokenData, demoTokenInfo } from './demo-data.mjs';

const DEMO_BASE = 'https://api.coingecko.com/api/v3';
const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
const PUBLIC_BASE = 'https://api.geckoterminal.com/api/v2';

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function authorityPresence(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'no' || normalized === 'none' || normalized === 'null' || normalized === '') return false;
    return true;
  }
  return Boolean(value);
}

async function fetchJson(url, headers = {}) {
  const response = await fetch(url, {
    headers: { accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(15_000)
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const error = new Error(`CoinGecko request failed with HTTP ${response.status}`);
    error.status = response.status;
    error.body = body.slice(0, 300);
    throw error;
  }
  return response.json();
}

export function normalizeCoinGecko({ tokenPayload, infoPayload, holdersPayload }) {
  const token = tokenPayload?.data?.attributes ?? {};
  const info = infoPayload?.data?.attributes ?? {};
  const included = Array.isArray(tokenPayload?.included) ? tokenPayload.included : [];
  const topPool = included.find((item) => item.type === 'pool') ?? null;
  const pool = topPool?.attributes ?? {};
  const holders = holdersPayload?.data?.attributes?.holders;
  const exactTopHolderPct = Array.isArray(holders)
    ? holders.slice(0, 10).reduce((sum, holder) => sum + (numberOrNull(holder.percentage) ?? 0), 0)
    : null;

  return {
    name: info.name ?? token.name ?? 'Unknown token',
    symbol: info.symbol ?? token.symbol ?? '—',
    imageUrl: info.image_url ?? token.image_url ?? null,
    priceUsd: numberOrNull(token.price_usd),
    fdvUsd: numberOrNull(token.fdv_usd),
    marketCapUsd: numberOrNull(token.market_cap_usd),
    volume24hUsd: numberOrNull(token.volume_usd?.h24),
    liquidityUsd: numberOrNull(token.total_reserve_in_usd),
    priceChange24hPct: numberOrNull(token.price_change_percentage?.h24),
    gtScore: numberOrNull(info.gt_score),
    holderCount: numberOrNull(info.holders?.count),
    top10HolderPct: exactTopHolderPct ?? numberOrNull(info.holders?.distribution_percentage?.top_10),
    mintAuthorityPresent: authorityPresence(info.mint_authority),
    freezeAuthorityPresent: authorityPresence(info.freeze_authority),
    honeypot: typeof info.is_honeypot === 'boolean' ? info.is_honeypot : null,
    topPool: topPool
      ? {
          address: pool.address ?? topPool.id?.replace(/^solana_/, '') ?? null,
          name: pool.name ?? null,
          reserveUsd: numberOrNull(pool.reserve_in_usd),
          volume24hUsd: numberOrNull(pool.volume_usd?.h24),
          createdAt: pool.pool_created_at ?? null,
          buys24h: numberOrNull(pool.transactions?.h24?.buys),
          sells24h: numberOrNull(pool.transactions?.h24?.sells),
          buyers24h: numberOrNull(pool.transactions?.h24?.buyers),
          sellers24h: numberOrNull(pool.transactions?.h24?.sellers)
        }
      : null
  };
}

export async function getCoinGeckoToken(mint, config) {
  if (config.appMode === 'demo') {
    return {
      data: normalizeCoinGecko({ tokenPayload: demoTokenData(mint), infoPayload: demoTokenInfo(mint) }),
      source: 'Built-in demo snapshot (not live market data)'
    };
  }

  const keyType = config.coingeckoKeyType === 'pro' ? 'pro' : 'demo';
  const base = keyType === 'pro' ? PRO_BASE : DEMO_BASE;
  const headerName = keyType === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';
  const hasUsableKey = config.coingeckoApiKey && !config.coingeckoApiKey.includes('PLACEHOLDER');
  const headers = hasUsableKey ? { [headerName]: config.coingeckoApiKey } : {};

  const requestSet = async (requestBase, requestHeaders) => {
    const encodedMint = encodeURIComponent(mint);
    const [tokenPayload, infoPayload] = await Promise.all([
      fetchJson(`${requestBase}/onchain/networks/solana/tokens/${encodedMint}?include=top_pools`, requestHeaders),
      fetchJson(`${requestBase}/onchain/networks/solana/tokens/${encodedMint}/info`, requestHeaders)
    ]);

    let holdersPayload = null;
    if (keyType === 'pro' && hasUsableKey) {
      holdersPayload = await fetchJson(
        `${requestBase}/onchain/networks/solana/tokens/${encodedMint}/top_holders?holders=10`,
        requestHeaders
      ).catch(() => null);
    }

    return normalizeCoinGecko({ tokenPayload, infoPayload, holdersPayload });
  };

  try {
    return {
      data: await requestSet(base, headers),
      source: hasUsableKey ? `CoinGecko ${keyType} API` : 'CoinGecko API (no key configured)'
    };
  } catch (error) {
    if (!config.coingeckoPublicFallback) throw error;
    const [tokenPayload, infoPayload] = await Promise.all([
      fetchJson(`${PUBLIC_BASE}/networks/solana/tokens/${encodeURIComponent(mint)}?include=top_pools`),
      fetchJson(`${PUBLIC_BASE}/networks/solana/tokens/${encodeURIComponent(mint)}/info`)
    ]);
    return {
      data: normalizeCoinGecko({ tokenPayload, infoPayload }),
      source: 'CoinGecko/GeckoTerminal public onchain fallback'
    };
  }
}
