import mysql from 'mysql2/promise';

const conn = await mysql.createConnection(process.env.DATABASE_URL);

// Fetch all active analyses
const [rows] = await conn.execute(
  'SELECT id, topic, jsonPayload FROM strategos_analyses WHERE isActive = 1'
);

for (const row of rows) {
  const payload = JSON.parse(row.jsonPayload);
  let changed = false;

  for (const scenario of (payload.scenarios ?? [])) {
    // Only fix if market_implication is still a string
    if (typeof scenario.market_implication !== 'string') continue;
    changed = true;

    const raw = scenario.market_implication;
    // Split on " · " or "; "
    const sep = raw.includes(' · ') ? ' · ' : '; ';
    const parts = raw.split(sep).map(s => s.trim()).filter(Boolean);

    scenario.market_implication = parts.map(part => {
      // Try to split "Asset · outcome" or "Asset outcome-verb"
      // First try inner " · " split
      const innerParts = part.split(' · ');
      if (innerParts.length >= 2) {
        const asset = innerParts[0].trim();
        const target = innerParts.slice(1).join(' · ').trim();
        const lc = target.toLowerCase();
        const direction = /\bstabilis|\breopens|\boutperform|\bgain|\bstrengthen|\bappreciat|\brises?|\bup\b|\+/.test(lc) ? 'up'
          : /\bweaken|\bdeclin|\brisk.?off|\bsell.?off|\bflight|\bfalls?|\bdown\b|\bfreeze|\bsanction/.test(lc) ? 'down'
          : 'neutral';
        return { asset, direction, target };
      }
      // Otherwise treat whole part as target with no asset
      const lc = part.toLowerCase();
      const direction = /\bstabilis|\breopens|\boutperform|\bgain|\bstrengthen|\bappreciat|\brises?|\bup\b|\+/.test(lc) ? 'up'
        : /\bweaken|\bdeclin|\brisk.?off|\bsell.?off|\bflight|\bfalls?|\bdown\b|\bfreeze|\bsanction/.test(lc) ? 'down'
        : 'neutral';
      return { asset: '', direction, target: part };
    });
  }

  if (changed) {
    await conn.execute(
      'UPDATE strategos_analyses SET jsonPayload = ? WHERE id = ?',
      [JSON.stringify(payload), row.id]
    );
    console.log(`Updated analysis ${row.id}: ${row.topic}`);
  }
}

// Now manually set the correct structured data for all 3 analyses
// Russia-Ukraine (id 60001)
const [ruRows] = await conn.execute('SELECT id, jsonPayload FROM strategos_analyses WHERE id = 60001');
if (ruRows.length > 0) {
  const p = JSON.parse(ruRows[0].jsonPayload);
  const scenarioData = {
    A: [
      { asset: 'European energy', direction: 'up', target: 'stabilises' },
      { asset: 'Grain corridor', direction: 'up', target: 'reopens partially' },
      { asset: 'EUR/USD', direction: 'up', target: 'strengthens' },
    ],
    B: [
      { asset: 'Russian rouble', direction: 'down', target: 'weakens' },
      { asset: 'Russian defence', direction: 'up', target: 'outperforms' },
      { asset: 'European energy', direction: 'neutral', target: 'elevated' },
    ],
    C: [
      { asset: 'European equities', direction: 'down', target: 'broad sell-off' },
      { asset: 'Russian assets', direction: 'down', target: 'sanctions freeze' },
      { asset: 'Energy', direction: 'up', target: '+28-38%' },
      { asset: 'Gold', direction: 'up', target: '+10-15%' },
    ],
  };
  for (const s of p.scenarios) {
    if (scenarioData[s.id]) s.market_implication = scenarioData[s.id];
  }
  await conn.execute('UPDATE strategos_analyses SET jsonPayload = ? WHERE id = 60001', [JSON.stringify(p)]);
  console.log('Set structured market_implication for Russia-Ukraine');
}

// China-Taiwan (id 60002)
const [ctRows] = await conn.execute('SELECT id, jsonPayload FROM strategos_analyses WHERE id = 60002');
if (ctRows.length > 0) {
  const p = JSON.parse(ctRows[0].jsonPayload);
  const scenarioData = {
    A: [
      { asset: 'TSMC / Semis', direction: 'up', target: 'premium +5-8%' },
      { asset: 'USD/TWD', direction: 'neutral', target: 'stable' },
      { asset: 'Tech supply chain', direction: 'up', target: 'resilient' },
    ],
    B: [
      { asset: 'Asian equities', direction: 'down', target: 'sell-off' },
      { asset: 'Semiconductors', direction: 'down', target: '-15-25%' },
      { asset: 'Gold', direction: 'up', target: '+5-8%' },
    ],
    C: [
      { asset: 'Asian equities', direction: 'down', target: 'broad sell-off' },
      { asset: 'USD', direction: 'up', target: 'safe-haven surge' },
      { asset: 'Semiconductors', direction: 'down', target: '-25-40%' },
      { asset: 'Gold', direction: 'up', target: '+15-20%' },
    ],
  };
  for (const s of p.scenarios) {
    if (scenarioData[s.id]) s.market_implication = scenarioData[s.id];
  }
  await conn.execute('UPDATE strategos_analyses SET jsonPayload = ? WHERE id = 60002', [JSON.stringify(p)]);
  console.log('Set structured market_implication for China-Taiwan');
}

// US-Iran (id 60003)
const [uiRows] = await conn.execute('SELECT id, jsonPayload FROM strategos_analyses WHERE id = 60003');
if (uiRows.length > 0) {
  const p = JSON.parse(uiRows[0].jsonPayload);
  const scenarioData = {
    A: [
      { asset: 'WTI Crude', direction: 'down', target: '-5-8%' },
      { asset: 'USD/IRR', direction: 'neutral', target: 'stable' },
      { asset: 'Regional equities', direction: 'up', target: 'relief rally' },
    ],
    B: [
      { asset: 'WTI Crude', direction: 'up', target: '+12-18%' },
      { asset: 'Gold', direction: 'up', target: '+3-5%' },
      { asset: 'USD', direction: 'up', target: 'safe-haven bid' },
    ],
    C: [
      { asset: 'WTI Crude', direction: 'up', target: '+25-40%' },
      { asset: 'Gold', direction: 'up', target: '+8-12%' },
      { asset: 'Risk assets', direction: 'down', target: 'broad sell-off' },
      { asset: 'NATO defence', direction: 'up', target: 'elevated' },
    ],
  };
  for (const s of p.scenarios) {
    if (scenarioData[s.id]) s.market_implication = scenarioData[s.id];
  }
  await conn.execute('UPDATE strategos_analyses SET jsonPayload = ? WHERE id = 60003', [JSON.stringify(p)]);
  console.log('Set structured market_implication for US-Iran');
}

await conn.end();
console.log('Done.');
