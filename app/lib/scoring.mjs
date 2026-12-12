function daysOld(isoDate) {
  if (!isoDate) return null;
  const created = new Date(isoDate).getTime();
  if (!Number.isFinite(created)) return null;
  return Math.max(0, (Date.now() - created) / 86_400_000);
}

function addCheck(checks, id, label, status, detail, impact = 0) {
  checks.push({ id, label, status, detail, impact });
  return impact;
}

export function scoreToken({ coingecko, solana }) {
  const checks = [];
  let score = 100;
  let cap = 100;

  const rpcMintPresent = solana.mint.mintAuthority ? true : solana.mint.mintAuthority === null ? false : null;
  const rpcFreezePresent = solana.mint.freezeAuthority ? true : solana.mint.freezeAuthority === null ? false : null;

  const mintDisagrees =
    coingecko.mintAuthorityPresent !== null && rpcMintPresent !== null && coingecko.mintAuthorityPresent !== rpcMintPresent;
  const freezeDisagrees =
    coingecko.freezeAuthorityPresent !== null &&
    rpcFreezePresent !== null &&
    coingecko.freezeAuthorityPresent !== rpcFreezePresent;

  if (mintDisagrees || freezeDisagrees) {
    cap = Math.min(cap, 49);
    score += addCheck(
      checks,
      'source-agreement',
      'CoinGecko and Solana agree',
      'fail',
      'The authority data does not match between CoinGecko and the live mint account. DoubleCheck caps the score until the conflict is resolved.',
      -20
    );
  } else {
    addCheck(
      checks,
      'source-agreement',
      'CoinGecko and Solana agree',
      'pass',
      'The authority view matches the live Solana mint account, or one source did not publish a conflicting value.'
    );
  }

  if (rpcMintPresent) {
    score += addCheck(
      checks,
      'mint-authority',
      'New supply cannot be created',
      'fail',
      'A mint authority is still live on Solana, so whoever controls it can create more tokens and dilute holders.',
      -25
    );
  } else if (rpcMintPresent === false) {
    addCheck(checks, 'mint-authority', 'New supply cannot be created', 'pass', 'The live mint account has no mint authority.');
  } else {
    score += addCheck(checks, 'mint-authority', 'New supply cannot be created', 'warn', 'The mint authority could not be confirmed.', -5);
  }

  if (rpcFreezePresent) {
    score += addCheck(
      checks,
      'freeze-authority',
      'Holder accounts cannot be frozen by an authority',
      'fail',
      'A freeze authority is still live. That authority can freeze token accounts, including a buyer’s account.',
      -20
    );
  } else if (rpcFreezePresent === false) {
    addCheck(
      checks,
      'freeze-authority',
      'Holder accounts cannot be frozen by an authority',
      'pass',
      'The live mint account has no freeze authority.'
    );
  } else {
    score += addCheck(checks, 'freeze-authority', 'Holder accounts cannot be frozen by an authority', 'warn', 'The freeze authority could not be confirmed.', -5);
  }

  if (coingecko.honeypot === true) {
    cap = Math.min(cap, 25);
    score += addCheck(checks, 'honeypot', 'No honeypot flag', 'fail', 'CoinGecko flags this token as a honeypot.', -50);
  } else if (coingecko.honeypot === false) {
    addCheck(checks, 'honeypot', 'No honeypot flag', 'pass', 'CoinGecko does not flag this token as a honeypot.');
  }

  if (coingecko.gtScore !== null) {
    const impact = coingecko.gtScore < 40 ? -30 : coingecko.gtScore < 60 ? -18 : coingecko.gtScore < 75 ? -8 : 0;
    score += addCheck(
      checks,
      'gt-score',
      'CoinGecko GT Score',
      impact <= -18 ? 'fail' : impact < 0 ? 'warn' : 'pass',
      `GT Score is ${coingecko.gtScore.toFixed(1)} out of 100. It is one signal, not a guarantee.`,
      impact
    );
  }

  if (coingecko.liquidityUsd !== null) {
    const impact = coingecko.liquidityUsd < 10_000 ? -25 : coingecko.liquidityUsd < 100_000 ? -12 : coingecko.liquidityUsd < 1_000_000 ? -5 : 0;
    score += addCheck(
      checks,
      'liquidity',
      'There is meaningful liquidity',
      impact <= -12 ? 'fail' : impact < 0 ? 'warn' : 'pass',
      `CoinGecko reports about $${Math.round(coingecko.liquidityUsd).toLocaleString('en-US')} in total pool reserves. Thin liquidity can make exits expensive.`,
      impact
    );
  }

  if (coingecko.top10HolderPct !== null) {
    const impact = coingecko.top10HolderPct > 50 ? -20 : coingecko.top10HolderPct > 35 ? -12 : coingecko.top10HolderPct > 25 ? -6 : 0;
    score += addCheck(
      checks,
      'holder-concentration',
      'Supply is not highly concentrated',
      impact <= -12 ? 'fail' : impact < 0 ? 'warn' : 'pass',
      `The top 10 holders account for about ${coingecko.top10HolderPct.toFixed(1)}% of supply in CoinGecko’s holder view.`,
      impact
    );
  }

  const age = daysOld(coingecko.topPool?.createdAt);
  if (age !== null) {
    const impact = age < 1 ? -15 : age < 7 ? -8 : 0;
    score += addCheck(
      checks,
      'pool-age',
      'The main pool is not brand new',
      impact <= -8 ? 'warn' : 'pass',
      age < 1 ? 'The leading pool is less than a day old.' : `The leading pool is about ${Math.floor(age)} days old.`,
      impact
    );
  }

  const buys = coingecko.topPool?.buys24h;
  const sells = coingecko.topPool?.sells24h;
  if (typeof buys === 'number' && typeof sells === 'number' && buys + sells > 0) {
    const sellRatio = sells / Math.max(1, buys);
    const impact = sellRatio > 1.5 ? -8 : sellRatio > 1.2 ? -4 : 0;
    score += addCheck(
      checks,
      'trade-balance',
      'Selling is not overwhelming buying',
      impact < 0 ? 'warn' : 'pass',
      `The leading pool shows ${buys.toLocaleString('en-US')} buys and ${sells.toLocaleString('en-US')} sells in 24 hours.`,
      impact
    );
  }

  if (solana.wallet?.hasFrozenAccount) {
    cap = 0;
    score += addCheck(
      checks,
      'wallet-frozen',
      'Your token account is usable',
      'fail',
      'Solana reports that your token account for this mint is frozen.',
      -100
    );
  } else if (solana.wallet) {
    addCheck(
      checks,
      'wallet-frozen',
      'Your token account is usable',
      solana.wallet.accounts.length ? 'pass' : 'warn',
      solana.wallet.accounts.length
        ? 'Your token account is not frozen.'
        : 'No token account for this mint was found in the supplied wallet.'
    );
  }

  score = Math.max(0, Math.min(cap, Math.round(score)));
  const verdict =
    score >= 80
      ? { label: 'Comparatively clean signals', tone: 'good', summary: 'No major warning stood out, but this is not a guarantee of safety.' }
      : score >= 60
        ? { label: 'Proceed carefully', tone: 'caution', summary: 'The token passed the biggest checks, with some risks or unknowns still visible.' }
        : score >= 40
          ? { label: 'High caution', tone: 'warning', summary: 'Several important warnings need attention before any swap.' }
          : { label: 'Avoid or stop', tone: 'danger', summary: 'A serious warning, source conflict or frozen-account signal is present.' };

  return { score, verdict, checks };
}
