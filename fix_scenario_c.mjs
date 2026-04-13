import { createConnection } from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const conn = await createConnection(process.env.DATABASE_URL);

// Get all active analyses
const [rows] = await conn.execute('SELECT id, topic, jsonPayload AS payload FROM strategos_analyses WHERE isActive = 1');

for (const row of rows) {
  const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
  let changed = false;

  if (payload.scenarios) {
    for (const scenario of payload.scenarios) {
      // Fix Scenario C for all analyses — replace sentence-style market_implication with proper asset names
      if (scenario.id === 'C') {
        const topic = row.topic?.toLowerCase() ?? '';
        if (topic.includes('iran') || topic.includes('hormuz') || topic.includes('us-iran')) {
          // US-Iran Scenario C: Risk-off
          scenario.market_implication = 'Risk assets · broad sell-off; Gold · +8-12%; WTI Crude · +15-20%; NATO defence · elevated';
          changed = true;
        } else if (topic.includes('russia') || topic.includes('ukraine')) {
          // Russia-Ukraine Scenario C: Escalation
          scenario.market_implication = 'European equities · broad sell-off; Russian assets · sanctions freeze; Energy · +20-30%; Gold · +10-15%';
          changed = true;
        } else if (topic.includes('china') || topic.includes('taiwan')) {
          // China-Taiwan Scenario C: Military action
          scenario.market_implication = 'Asian equities · broad sell-off; USD · safe-haven surge; Semiconductors · -25-40%; Gold · +15-20%';
          changed = true;
        }
      }
      // Also fix Scenario B if it has sentence-style implication
      if (scenario.id === 'B') {
        const topic = row.topic?.toLowerCase() ?? '';
        if (topic.includes('russia') || topic.includes('ukraine')) {
          scenario.market_implication = 'Russian rouble · weakens; Russian defence · outperforms; European energy · elevated';
          changed = true;
        } else if (topic.includes('china') || topic.includes('taiwan')) {
          scenario.market_implication = 'Taiwan Strait shipping · disrupted; Semiconductors · -10-15%; USD · strengthens';
          changed = true;
        }
      }
    }
  }

  if (changed) {
    await conn.execute(
      'UPDATE strategos_analyses SET jsonPayload = ? WHERE id = ?',
      [JSON.stringify(payload), row.id]
    );
    console.log(`Updated analysis id=${row.id} topic="${row.topic}"`);
  }
}

await conn.end();
console.log('Done.');
