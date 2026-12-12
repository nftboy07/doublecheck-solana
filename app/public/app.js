const form = document.querySelector('#check-form');
const mintInput = document.querySelector('#mint');
const walletInput = document.querySelector('#wallet');
const statusBox = document.querySelector('#status');
const submitButton = document.querySelector('#submit');
const resultSection = document.querySelector('#result');
let latestResult = null;

const money = (value) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return 'Not available';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: Math.abs(value) >= 1_000_000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 4
  }).format(Number(value));
};

const number = (value, digits = 1) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return 'Not available';
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: digits });
};

const yesNoUnknown = (value) => (value === null || value === undefined ? 'Unknown' : value ? 'Yes' : 'No');
const authorityText = (present) => (present === null || present === undefined ? 'Unknown' : present ? 'Still live' : 'None');

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle('error', isError);
}

function fact(label, value) {
  return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
}

function render(result) {
  latestResult = result;
  resultSection.classList.remove('hidden');
  document.querySelector('#score').textContent = result.score;
  document.querySelector('#result-title').textContent = `${result.token.symbol} — ${result.verdict.label}`;
  document.querySelector('#verdict-summary').textContent = result.verdict.summary;
  document.querySelector('#source-line').textContent =
    `Checked ${new Date(result.checkedAt).toLocaleString()} · ${result.sources.coingecko} · ${result.sources.solana}` +
    (result.mode === 'demo' ? ' · Demo mode: sample data, not a live verdict.' : '');

  document.querySelector('#market-facts').innerHTML = [
    fact('Token', `${result.token.name} (${result.token.symbol})`),
    fact('Price', money(result.token.priceUsd)),
    fact('24h change', result.token.priceChange24hPct === null ? 'Not available' : `${number(result.token.priceChange24hPct, 2)}%`),
    fact('Liquidity / reserves', money(result.token.liquidityUsd)),
    fact('Market cap', money(result.token.marketCapUsd)),
    fact('GT Score', result.token.gtScore === null ? 'Not available' : `${number(result.token.gtScore)} / 100`),
    fact('Holders', number(result.token.holderCount, 0)),
    fact('Top 10 holders', result.token.top10HolderPct === null ? 'Not available' : `${number(result.token.top10HolderPct)}%`)
  ].join('');

  const cgMint = result.token.mintAuthorityPresent;
  const cgFreeze = result.token.freezeAuthorityPresent;
  const rpcMint = result.solana.mint.mintAuthority ? true : result.solana.mint.mintAuthority === null ? false : null;
  const rpcFreeze = result.solana.mint.freezeAuthority ? true : result.solana.mint.freezeAuthority === null ? false : null;

  document.querySelector('#authority-facts').innerHTML = [
    fact('CoinGecko mint authority', authorityText(cgMint)),
    fact('Solana mint authority', authorityText(rpcMint)),
    fact('CoinGecko freeze authority', authorityText(cgFreeze)),
    fact('Solana freeze authority', authorityText(rpcFreeze)),
    fact('Honeypot flag', yesNoUnknown(result.token.honeypot)),
    fact('Token program', result.solana.mint.ownerProgram ?? 'Not available')
  ].join('');

  const pool = result.token.topPool;
  document.querySelector('#pool-facts').innerHTML = pool
    ? [
        fact('Pool', pool.name ?? 'Not available'),
        fact('Reserves', money(pool.reserveUsd)),
        fact('24h volume', money(pool.volume24hUsd)),
        fact('Created', pool.createdAt ? new Date(pool.createdAt).toLocaleDateString() : 'Not available'),
        fact('24h buys / sells', `${number(pool.buys24h, 0)} / ${number(pool.sells24h, 0)}`)
      ].join('')
    : '<p>No leading pool was returned.</p>';

  const wallet = result.solana.wallet;
  document.querySelector('#wallet-result').innerHTML = wallet
    ? `<p><strong>${wallet.status}</strong></p>
       <p>Balance found: ${number(wallet.totalUiAmount, 6)} ${result.token.symbol}</p>
       <p>Frozen account: ${wallet.hasFrozenAccount ? '<strong>Yes — stop.</strong>' : 'No'}</p>`
    : 'No wallet supplied. Add a public key to check your own balance and frozen-account state.';

  document.querySelector('#checks').innerHTML = result.checks
    .map(
      (check) => `<li>
        <strong><span>${check.label}</span><span class="badge ${check.status}">${check.status}</span></strong>
        <p>${check.detail}</p>
      </li>`
    )
    .join('');

  resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const mint = mintInput.value.trim();
  const wallet = walletInput.value.trim();
  submitButton.disabled = true;
  setStatus('Reading CoinGecko and Solana…');

  try {
    const query = new URLSearchParams({ mint });
    if (wallet) query.set('wallet', wallet);
    const response = await fetch(`/api/check?${query.toString()}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.detail ? `${payload.error} ${payload.detail}` : payload.error);
    render(payload);
    setStatus('Check complete.');
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'The check failed.', true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelectorAll('[data-mint]').forEach((button) => {
  button.addEventListener('click', () => {
    mintInput.value = button.dataset.mint;
    mintInput.focus();
  });
});

document.querySelector('#connect-wallet').addEventListener('click', async () => {
  try {
    const provider = window.solana;
    if (!provider?.connect) {
      setStatus('No Phantom-compatible wallet was found in this browser. You can paste a public key instead.', true);
      return;
    }
    const result = await provider.connect();
    walletInput.value = result.publicKey.toString();
    setStatus('Wallet public key connected read-only. DoubleCheck will not ask you to sign.');
  } catch {
    setStatus('Wallet connection was cancelled.', true);
  }
});

document.querySelector('#copy-report').addEventListener('click', async () => {
  if (!latestResult) return;
  const report = [
    `DoubleCheck report — ${latestResult.token.name} (${latestResult.token.symbol})`,
    `Mint: ${latestResult.mint}`,
    `Score: ${latestResult.score}/100 — ${latestResult.verdict.label}`,
    latestResult.verdict.summary,
    `Price: ${money(latestResult.token.priceUsd)}`,
    `Liquidity: ${money(latestResult.token.liquidityUsd)}`,
    `Sources: ${latestResult.sources.coingecko}; ${latestResult.sources.solana}`,
    'Risk signals are not a guarantee.'
  ].join('\n');

  try {
    await navigator.clipboard.writeText(report);
    setStatus('Report copied.');
  } catch {
    setStatus('Copy was blocked by the browser. Use Print / save PDF instead.', true);
  }
});

document.querySelector('#print-report').addEventListener('click', () => window.print());
