import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCoinGeckoToken } from './lib/coingecko.mjs';
import { getSolanaTokenState, isLikelySolanaAddress } from './lib/solana.mjs';
import { scoreToken } from './lib/scoring.mjs';

const appDir = fileURLToPath(new URL('.', import.meta.url));
const publicDir = join(appDir, 'public');

const config = {
  appMode: process.env.APP_MODE ?? 'live',
  port: Number(process.env.PORT ?? 4173),
  coingeckoKeyType: process.env.COINGECKO_KEY_TYPE ?? 'demo',
  coingeckoApiKey: process.env.COINGECKO_API_KEY ?? '',
  coingeckoPublicFallback: (process.env.COINGECKO_PUBLIC_FALLBACK ?? 'true') !== 'false',
  solanaRpcUrl: process.env.SOLANA_RPC_URL ?? 'https://api.mainnet-beta.solana.com'
};

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  response.end(JSON.stringify(payload));
}

async function handleCheck(requestUrl, response) {
  const mint = requestUrl.searchParams.get('mint')?.trim();
  const wallet = requestUrl.searchParams.get('wallet')?.trim() || null;

  if (!isLikelySolanaAddress(mint)) {
    sendJson(response, 400, { error: 'Enter a valid Solana mint address (32–44 base58 characters).' });
    return;
  }
  if (wallet && !isLikelySolanaAddress(wallet)) {
    sendJson(response, 400, { error: 'The optional wallet address does not look like a Solana public key.' });
    return;
  }

  try {
    const [coingeckoResult, solana] = await Promise.all([
      getCoinGeckoToken(mint, config),
      getSolanaTokenState(mint, wallet, config)
    ]);
    const scoring = scoreToken({ coingecko: coingeckoResult.data, solana });

    sendJson(response, 200, {
      mint,
      checkedAt: new Date().toISOString(),
      mode: config.appMode,
      sources: { coingecko: coingeckoResult.source, solana: solana.source },
      token: coingeckoResult.data,
      solana: {
        mint: solana.mint,
        largestAccounts: solana.largestAccounts,
        wallet: solana.wallet
      },
      ...scoring
    });
  } catch (error) {
    console.error(error);
    sendJson(response, 502, {
      error:
        'DoubleCheck could not complete the live reads. Check the mint, API key and network, then try again. Demo mode remains available with APP_MODE=demo.',
      detail: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

async function serveStatic(requestUrl, response) {
  const requestedPath = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname;
  const safePath = normalize(requestedPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const filePath = join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      'content-type': mimeTypes[extname(filePath)] ?? 'application/octet-stream',
      'cache-control': 'no-cache'
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
}

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

  if (requestUrl.pathname === '/api/health') {
    sendJson(response, 200, { ok: true, app: 'DoubleCheck', mode: config.appMode });
    return;
  }
  if (requestUrl.pathname === '/api/check') {
    await handleCheck(requestUrl, response);
    return;
  }
  if (request.method !== 'GET') {
    response.writeHead(405);
    response.end('Method not allowed');
    return;
  }
  await serveStatic(requestUrl, response);
});

server.listen(config.port, '0.0.0.0', () => {
  console.log(`DoubleCheck running at http://127.0.0.1:${config.port} (${config.appMode} mode)`);
});
