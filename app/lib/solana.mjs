import { demoLargestAccounts, demoSolanaMint } from './demo-data.mjs';

const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
let rpcId = 1;

async function rpc(rpcUrl, method, params) {
  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: rpcId++, method, params }),
    signal: AbortSignal.timeout(15_000)
  });
  if (!response.ok) throw new Error(`Solana RPC ${method} failed with HTTP ${response.status}`);
  const payload = await response.json();
  if (payload.error) throw new Error(`Solana RPC ${method}: ${payload.error.message ?? 'unknown error'}`);
  return payload.result;
}

export function isLikelySolanaAddress(value) {
  return typeof value === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
}

export async function getSolanaTokenState(mint, wallet, config) {
  if (config.appMode === 'demo') {
    return {
      mint: demoSolanaMint(),
      largestAccounts: demoLargestAccounts(),
      wallet: wallet
        ? {
            address: wallet,
            accounts: [],
            totalUiAmount: 0,
            hasFrozenAccount: false,
            status: 'No demo token account found'
          }
        : null,
      source: 'Built-in demo Solana state (not a live RPC read)'
    };
  }

  const accountInfo = await rpc(config.solanaRpcUrl, 'getAccountInfo', [
    mint,
    { encoding: 'jsonParsed', commitment: 'confirmed' }
  ]);
  if (!accountInfo?.value) throw new Error('That address was not found on Solana mainnet.');

  const parsed = accountInfo.value.data?.parsed;
  if (parsed?.type !== 'mint' || !parsed?.info) {
    throw new Error('That Solana account exists, but it is not an SPL token mint.');
  }

  const largestResult = await rpc(config.solanaRpcUrl, 'getTokenLargestAccounts', [
    mint,
    { commitment: 'confirmed' }
  ]).catch(() => ({ value: [] }));

  let walletState = null;
  if (wallet) {
    const programIds = [TOKEN_PROGRAM, TOKEN_2022_PROGRAM];
    const accountGroups = await Promise.all(
      programIds.map((programId) =>
        rpc(config.solanaRpcUrl, 'getTokenAccountsByOwner', [
          wallet,
          { programId },
          { encoding: 'jsonParsed', commitment: 'confirmed' }
        ]).catch(() => ({ value: [] }))
      )
    );

    const accounts = accountGroups
      .flatMap((group) => group?.value ?? [])
      .map((entry) => entry.account?.data?.parsed?.info)
      .filter((info) => info?.mint === mint)
      .map((info) => ({
        owner: info.owner,
        uiAmount: Number(info.tokenAmount?.uiAmount ?? 0),
        amount: info.tokenAmount?.amount ?? '0',
        state: info.state ?? 'unknown'
      }));

    walletState = {
      address: wallet,
      accounts,
      totalUiAmount: accounts.reduce((sum, account) => sum + account.uiAmount, 0),
      hasFrozenAccount: accounts.some((account) => account.state === 'frozen'),
      status: accounts.length ? 'Token account found' : 'No token account found for this mint'
    };
  }

  return {
    mint: {
      ownerProgram: accountInfo.value.owner,
      supply: parsed.info.supply,
      decimals: parsed.info.decimals,
      mintAuthority: parsed.info.mintAuthority ?? null,
      freezeAuthority: parsed.info.freezeAuthority ?? null,
      isInitialized: Boolean(parsed.info.isInitialized)
    },
    largestAccounts: (largestResult?.value ?? []).map((account) => ({
      address: account.address,
      uiAmount: Number(account.uiAmount ?? 0)
    })),
    wallet: walletState,
    source: 'Solana mainnet JSON-RPC'
  };
}
