import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreToken } from '../lib/scoring.mjs';

const baseCoinGecko = {
  gtScore: 88,
  liquidityUsd: 2_500_000,
  top10HolderPct: 18,
  mintAuthorityPresent: false,
  freezeAuthorityPresent: false,
  honeypot: false,
  topPool: {
    createdAt: '2025-01-01T00:00:00Z',
    buys24h: 500,
    sells24h: 450
  }
};

const baseSolana = {
  mint: { mintAuthority: null, freezeAuthority: null },
  wallet: null
};

test('clean matching sources produce a high score', () => {
  const result = scoreToken({ coingecko: baseCoinGecko, solana: baseSolana });
  assert.equal(result.score, 100);
  assert.equal(result.verdict.label, 'Comparatively clean signals');
});

test('live mint and freeze authorities deduct points', () => {
  const result = scoreToken({
    coingecko: { ...baseCoinGecko, mintAuthorityPresent: true, freezeAuthorityPresent: true },
    solana: {
      mint: { mintAuthority: 'Authority111111111111111111111111111111111', freezeAuthority: 'Authority222222222222222222222222222222222' },
      wallet: null
    }
  });
  assert.equal(result.score, 55);
  assert.ok(result.checks.some((check) => check.id === 'mint-authority' && check.status === 'fail'));
});

test('source disagreement caps the score below the careful range', () => {
  const result = scoreToken({
    coingecko: { ...baseCoinGecko, mintAuthorityPresent: true },
    solana: baseSolana
  });
  assert.ok(result.score <= 49);
  assert.ok(result.checks.some((check) => check.id === 'source-agreement' && check.status === 'fail'));
});

test('a frozen wallet account forces a zero score', () => {
  const result = scoreToken({
    coingecko: baseCoinGecko,
    solana: {
      ...baseSolana,
      wallet: { hasFrozenAccount: true, accounts: [{ state: 'frozen' }] }
    }
  });
  assert.equal(result.score, 0);
  assert.equal(result.verdict.label, 'Avoid or stop');
});
