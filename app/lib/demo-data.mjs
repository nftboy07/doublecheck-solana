export function demoTokenData(mint) {
  return {
    data: {
      id: `solana_${mint}`,
      type: 'token',
      attributes: {
        address: mint,
        name: 'Demo Token',
        symbol: 'DEMO',
        decimals: 6,
        image_url: null,
        price_usd: '0.0425',
        fdv_usd: '4250000',
        market_cap_usd: '3180000',
        total_supply: '100000000',
        price_change_percentage: { h24: '8.42' },
        volume_usd: { h24: '612000' },
        total_reserve_in_usd: '428000'
      },
      relationships: {
        top_pools: { data: [{ id: 'solana_demo-pool', type: 'pool' }] }
      }
    },
    included: [
      {
        id: 'solana_demo-pool',
        type: 'pool',
        attributes: {
          name: 'DEMO / SOL',
          address: 'DemoPool1111111111111111111111111111111111',
          reserve_in_usd: '428000',
          volume_usd: { h24: '612000' },
          pool_created_at: '2026-11-18T10:00:00Z',
          transactions: {
            h24: { buys: 840, sells: 610, buyers: 390, sellers: 310 }
          }
        }
      }
    ]
  };
}

export function demoTokenInfo(mint) {
  return {
    data: {
      id: `solana_${mint}`,
      type: 'token_info',
      attributes: {
        address: mint,
        name: 'Demo Token',
        symbol: 'DEMO',
        gt_score: 71.5,
        is_honeypot: false,
        mint_authority: 'no',
        freeze_authority: 'no',
        holders: {
          count: 1842,
          distribution_percentage: { top_10: '28.4', '11_20': '9.1', '21_40': '11.6', rest: '50.9' }
        }
      }
    }
  };
}

export function demoSolanaMint() {
  return {
    ownerProgram: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    supply: '100000000000000',
    decimals: 6,
    mintAuthority: null,
    freezeAuthority: null,
    isInitialized: true
  };
}

export function demoLargestAccounts() {
  return [
    { address: 'DemoLargest11111111111111111111111111111111', uiAmount: 9200000 },
    { address: 'DemoLargest22222222222222222222222222222222', uiAmount: 6100000 },
    { address: 'DemoLargest33333333333333333333333333333333', uiAmount: 4300000 }
  ];
}
