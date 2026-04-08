import { createConnection } from 'mysql2/promise';

const url = process.env.DATABASE_URL;
if (!url) { console.log('NO DATABASE_URL'); process.exit(1); }

const conn = await createConnection(url);

const sqls = [
  `CREATE TABLE IF NOT EXISTS \`newsletter_subscriptions\` (
    \`id\` int AUTO_INCREMENT NOT NULL,
    \`userId\` int NOT NULL,
    \`topics\` json,
    \`frequency\` enum('daily','weekly','breaking') NOT NULL DEFAULT 'daily',
    \`isActive\` boolean NOT NULL DEFAULT true,
    \`createdAt\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY(\`id\`),
    UNIQUE KEY \`newsletter_subscriptions_userId_unique\` (\`userId\`)
  )`,
];

for (const s of sqls) {
  try {
    await conn.execute(s);
    console.log('OK:', s.slice(0, 60));
  } catch (e) {
    console.log('ERR:', e.message.slice(0, 120));
  }
}

await conn.end();
console.log('Done.');
