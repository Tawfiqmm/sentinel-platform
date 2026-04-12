import { createConnection } from "/home/ubuntu/youtube_live_viewer/node_modules/mysql2/promise.js";

const conn = await createConnection(process.env.DATABASE_URL);

const statements = [
  `CREATE TABLE IF NOT EXISTS \`app_settings\` (
    \`key\` varchar(100) NOT NULL,
    \`value\` text,
    \`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT \`app_settings_key\` PRIMARY KEY(\`key\`)
  )`,
  `CREATE TABLE IF NOT EXISTS \`strategos_analyses\` (
    \`id\` int AUTO_INCREMENT NOT NULL,
    \`topic\` varchar(255) NOT NULL,
    \`confidence\` enum('HIGH','MEDIUM','LOW') NOT NULL DEFAULT 'MEDIUM',
    \`effectiveWindowDays\` int NOT NULL DEFAULT 14,
    \`isActive\` boolean NOT NULL DEFAULT false,
    \`jsonPayload\` json NOT NULL,
    \`markdownFull\` text,
    \`createdAt\` timestamp NOT NULL DEFAULT (now()),
    \`updatedAt\` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT \`strategos_analyses_id\` PRIMARY KEY(\`id\`)
  )`,
  `ALTER TABLE \`newsletter_subscriptions\` MODIFY COLUMN \`frequency\` enum('daily','twice_weekly','weekly','off') NOT NULL DEFAULT 'off'`,
  `ALTER TABLE \`x_accounts\` MODIFY COLUMN \`stance\` enum('neutral','institutional','pro-narrative','official') NOT NULL DEFAULT 'neutral'`,
  `ALTER TABLE \`flagged_headlines\` ADD COLUMN IF NOT EXISTS \`analysisTag\` varchar(100)`,
];

for (const sql of statements) {
  try {
    await conn.execute(sql);
    console.log("OK:", sql.slice(0, 60));
  } catch (e) {
    if (e.code === "ER_TABLE_EXISTS_ERROR" || e.code === "ER_DUP_FIELDNAME") {
      console.log("SKIP (already exists):", sql.slice(0, 60));
    } else {
      console.error("ERROR:", e.message, "\nSQL:", sql.slice(0, 100));
    }
  }
}

// Seed the US-Iran sample analysis
const samplePayload = {
  topic: "US-Iran Ceasefire: Strategic Assessment",
  confidence: "MEDIUM",
  effective_window_days: 10,
  updated_at: "2026-04-08T18:10:44Z",
  fulcrum_constraint: "Whether Pezeshkian controls IRGC operational decisions",
  methodology_note: "6-step STRATEGOS · bias-corrected · Bayesian updated",
  source_bias: { pro_narrative: 60, neutral: 22, anti_narrative: 18 },
  scenarios: [
    {
      id: "B", name: "Frozen Fragility", driver: "Ceasefire collapses on extension",
      probability: 41, probability_range_low: 30, probability_range_high: 52,
      window: "30 days", is_base: true,
      market_implication: "Crude $88-95 → · Gold elevated ↑ · Energy hedge maintained",
      plot_type: "CYCLES", phase: "GPT_DOMINANT"
    },
    {
      id: "C", name: "Preemptive Rupture", driver: "IRGC acts before diplomatic window closes",
      probability: 33, probability_range_low: 22, probability_range_high: 44,
      window: "14 days", is_base: false,
      market_implication: "WTI $110-120 ↑ · Gold $3,400+ ↑ · GCC Equities -5 to -8%",
      plot_type: "SHOCK", phase: "CRISIS"
    },
    {
      id: "A", name: "Structured Transition", driver: "Pezeshkian secures IRGC compliance",
      probability: 26, probability_range_low: 15, probability_range_high: 37,
      window: "60 days", is_base: false,
      market_implication: "WTI $75-82 ↓ · Gold $2,900 ↓ · Risk-on rally",
      plot_type: "RESOLUTION", phase: "STABILISATION"
    }
  ],
  tripwires: [
    {
      severity: "CRITICAL", title: "IRGC operational movement detected",
      condition: "IRGC announces extension of naval exercises or missile unit repositioning",
      scenario_signal: "C", probability_update: "C rises to 65% · B drops to 25% · A drops to 10%",
      analyst_action: "Activate Hormuz contingency · alert Gulf state partners · ceasefire collapse 72-96h"
    },
    {
      severity: "WATCH", title: "Ceasefire extension talks stall",
      condition: "No joint statement issued within 72h of scheduled extension deadline",
      scenario_signal: "B", probability_update: "B rises to 55% · C rises to 38% · A drops to 7%",
      analyst_action: "Monitor Al Arabiya and Iran International for conflicting narratives"
    },
    {
      severity: "POSITIVE", title: "Pezeshkian-Trump back-channel confirmed",
      condition: "Credible report of direct communication between offices",
      scenario_signal: "A", probability_update: "A rises to 45% · B drops to 35% · C drops to 20%",
      analyst_action: "Reduce energy hedge · increase GCC equity exposure"
    }
  ],
  assumptions: [
    { text: "Pezeshkian controls IRGC operational decisions", status: "FRAGILE" },
    { text: "Trump prioritises deal narrative over Israeli alliance", status: "FRAGILE" },
    { text: "Gulf/China economic pressure sustains compliance", status: "MEDIUM" },
    { text: "Ceasefire monitoring mechanisms remain functional", status: "SOLID" }
  ],
  alternate_branches: [
    {
      label: "Branch 1", title: "IRGC operates independently of Pezeshkian",
      probabilities: { A: 10, B: 25, C: 65 }
    },
    {
      label: "Branch 2", title: "Trump breaks ceasefire to back Israel",
      probabilities: { A: 5, B: 20, C: 75 }
    }
  ],
  actor_credibility: [
    { name: "US Military", credibility: 75, color: "green" },
    { name: "Trump / Deal", credibility: 60, color: "blue" },
    { name: "Pezeshkian", credibility: 50, color: "amber" },
    { name: "IRGC", credibility: 40, color: "red" }
  ],
  signals: [
    {
      dot_color: "green",
      text: "US-Iran ceasefire confirmed — Trump signals sanctions discussion pathway",
      tag: "PE", source: "Reuters", weight: "1.0", weight_label: "ANCHOR"
    },
    {
      dot_color: "blue",
      text: "Iranian foreign ministry confirms 10-day ceasefire extension under review",
      tag: "DI", source: "Al Arabiya EN", weight: "0.8", weight_label: "WEIGHTED"
    },
    {
      dot_color: "amber",
      text: "IRGC naval exercises in Gulf of Oman extended by 48 hours — unconfirmed",
      tag: "MI", source: "OSINTdefender", weight: "0.5", weight_label: "PARTIAL"
    },
    {
      dot_color: "blue",
      text: "Saudi Arabia signals support for ceasefire framework at Arab League session",
      tag: "DI", source: "Bloomberg", weight: "0.8", weight_label: "WEIGHTED"
    },
    {
      dot_color: "red",
      text: "Pro-IRGC Telegram channels claim ceasefire is a tactical pause only",
      tag: "IO", source: "Telegram/IRGC-linked", weight: "0.2", weight_label: "DOWNWEIGHTED"
    },
    {
      dot_color: "blue",
      text: "Lloyd's war-risk premium for Hormuz Strait holds at 0.35% — no spike",
      tag: "MK", source: "Lloyd's", weight: "0.9", weight_label: "WEIGHTED"
    }
  ],
  signal_volume: [22,30,28,38,42,35,50,55,48,60,58,65,80,88,100,95],
  market_movements: {
    B: [
      { asset: "WTI Crude", direction: "flat", target: "$88-95", note: "Hormuz premium holds" },
      { asset: "Gold", direction: "up", target: "$3,200+", note: "Safe-haven sustained" },
      { asset: "S&P 500", direction: "down", target: "Flat/-2%", note: "Uncertainty premium" }
    ],
    C: [
      { asset: "WTI Crude", direction: "up", target: "$110-120", note: "Hormuz closure risk" },
      { asset: "Gold", direction: "up", target: "$3,400+", note: "Crisis safe-haven" },
      { asset: "GCC Equities", direction: "down", target: "-5 to -8%", note: "Direct conflict" }
    ]
  },
  analyst_actions: [
    "Monitor Lloyd's Hormuz war-risk shipping premiums daily — clearest real-money ceasefire signal",
    "Watch for US public statement restraining Israeli Lebanon operations — silence = Scenario C rising",
    "Verify ACLED for IRGC-linked target strikes in Syria/Iraq within 72h window",
    "Resolve information gap: is Pezeshkian's ceasefire commitment formally endorsed by Supreme Leader?"
  ]
};

try {
  const [existing] = await conn.execute("SELECT id FROM strategos_analyses WHERE isActive = 1 LIMIT 1");
  if (existing.length === 0) {
    await conn.execute(
      "INSERT INTO strategos_analyses (topic, confidence, effectiveWindowDays, isActive, jsonPayload, markdownFull) VALUES (?, ?, ?, ?, ?, ?)",
      [
        "US-Iran Ceasefire: Strategic Assessment",
        "MEDIUM",
        10,
        true,
        JSON.stringify(samplePayload),
        "# US-Iran Ceasefire: Strategic Assessment\n\nBase scenario: Frozen Fragility (41%). See full analysis in dashboard."
      ]
    );
    console.log("Seeded sample STRATEGOS analysis");
  } else {
    console.log("Active analysis already exists, skipping seed");
  }
} catch (e) {
  console.error("Seed error:", e.message);
}

await conn.end();
console.log("Migration complete");
