// Run: node seed_analyses.mjs
import { createConnection } from "mysql2/promise";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL env var not set");

const ruUkrainePayload = {
  topic: "Russia-Ukraine Conflict — Ceasefire Prospects",
  confidence: "MEDIUM",
  effective_window_days: 30,
  updated_at: new Date().toISOString(),
  fulcrum_constraint: "NATO unity on continued military aid",
  methodology_note: "Bayesian update on diplomatic signal velocity and frontline attrition rate",
  source_bias: { pro_narrative: 31, neutral: 45, anti_narrative: 24 },
  scenarios: [
    { id: "A", name: "Frozen Conflict", driver: "Exhaustion on both sides, no territorial resolution", probability: 45, probability_range_low: 38, probability_range_high: 52, window: "3-6 months", is_base: true, market_implication: "European energy prices stabilise; grain corridor reopens partially" },
    { id: "B", name: "Ukrainian Counteroffensive", driver: "F-16 deliveries complete, summer offensive window opens", probability: 30, probability_range_low: 22, probability_range_high: 38, window: "2-4 months", is_base: false, market_implication: "Russian rouble weakens; defence sector outperforms" },
    { id: "C", name: "Escalation to NATO Article 5", driver: "Accidental strike on Polish territory or Baltic state incident", probability: 25, probability_range_low: 15, probability_range_high: 33, window: "0-6 months", is_base: false, market_implication: "Risk-off across all asset classes; gold +8-12%" }
  ],
  tripwires: [
    { severity: "ACTIVE", title: "F-16 operational deployment", condition: "Ukrainian Air Force confirms first combat sorties", scenario_signal: "B", probability_update: "+8% to Scenario B", analyst_action: "Raise Scenario B to 38%, reduce Scenario A to 37%" },
    { severity: "WATCH", title: "Kherson dam reconstruction", condition: "UN confirms reconstruction funding secured", scenario_signal: "A", probability_update: "+5% to Scenario A", analyst_action: "Signals de-escalation intent from Moscow" },
    { severity: "WATCH", title: "Trump-Zelensky direct call", condition: "White House confirms bilateral call on peace framework", scenario_signal: "A", probability_update: "+7% to Scenario A", analyst_action: "Monitor for ceasefire line coordinates" }
  ],
  assumptions: [
    { text: "NATO continues unified military aid package", status: "HOLDING" },
    { text: "No nuclear weapon use by Russia", status: "HOLDING" },
    { text: "China maintains economic support for Russia without military hardware", status: "HOLDING" },
    { text: "US Congress approves next Ukraine supplemental", status: "AT RISK" }
  ],
  signals: [
    { dot_color: "#ef4444", text: "Russia mobilises 150,000 additional reserves", tag: "MILITARY", source: "ISW", weight: "HIGH", weight_label: "High" },
    { dot_color: "#f59e0b", text: "Grain corridor negotiations resumed in Istanbul", tag: "DIPLOMATIC", source: "Reuters", weight: "MEDIUM", weight_label: "Medium" },
    { dot_color: "#f59e0b", text: "Zelensky meets Macron and Scholz on peace framework", tag: "DIPLOMATIC", source: "AFP", weight: "MEDIUM", weight_label: "Medium" },
    { dot_color: "#22c55e", text: "Frontline movement below 2km/week — attrition phase", tag: "MILITARY", source: "ISW", weight: "LOW", weight_label: "Low" }
  ],
  signal_volume: [12, 18, 15, 22, 19, 28, 31, 24, 18, 22, 25, 29, 33, 27],
  market_movements: {
    immediate: [
      { asset: "European Natural Gas", direction: "UP", target: "+4-7%", note: "Supply disruption risk premium" },
      { asset: "Wheat Futures", direction: "UP", target: "+3-5%", note: "Black Sea corridor uncertainty" }
    ],
    "30_day": [
      { asset: "EUR/USD", direction: "DOWN", target: "-1.5-2.5%", note: "European growth headwind" },
      { asset: "Defence ETF (ITA)", direction: "UP", target: "+5-8%", note: "NATO spending commitments" }
    ]
  },
  analyst_actions: [
    "Monitor F-16 operational status daily",
    "Track Trump-Zelensky communication cadence",
    "Watch Russian reserve mobilisation numbers",
    "Flag any Baltic state incident within 24 hours"
  ]
};

const chinaPayload = {
  topic: "China-Taiwan Strait — Military Posture Assessment",
  confidence: "LOW",
  effective_window_days: 60,
  updated_at: new Date().toISOString(),
  fulcrum_constraint: "US carrier strike group positioning in Western Pacific",
  methodology_note: "Low confidence due to PLA opacity; signals-based inference only",
  source_bias: { pro_narrative: 18, neutral: 52, anti_narrative: 30 },
  scenarios: [
    { id: "A", name: "Status Quo — Elevated Tension", driver: "PLA exercises continue without crossing median line", probability: 55, probability_range_low: 45, probability_range_high: 65, window: "6-12 months", is_base: true, market_implication: "TSMC -3-5% on risk premium; USD/TWD stable" },
    { id: "B", name: "Naval Blockade — Partial", driver: "PLA Navy enforces exclusion zone around Taiwan ports", probability: 28, probability_range_low: 18, probability_range_high: 38, window: "3-9 months", is_base: false, market_implication: "Global semiconductor supply shock; TSMC -25-40%; tech sector -15%" },
    { id: "C", name: "Kinetic Conflict", driver: "Taiwan formal independence declaration triggers PLA response", probability: 17, probability_range_low: 8, probability_range_high: 26, window: "12-24 months", is_base: false, market_implication: "Global recession scenario; risk-off across all asset classes" }
  ],
  tripwires: [
    { severity: "WATCH", title: "PLA amphibious exercise — Eastern Theatre", condition: "Satellite confirms landing craft deployment above 40 vessels", scenario_signal: "B", probability_update: "+10% to Scenario B", analyst_action: "Immediate escalation to HIGH confidence; notify all subscribers" },
    { severity: "WATCH", title: "USS Ronald Reagan repositioning", condition: "CSG moves within 200nm of Taiwan Strait", scenario_signal: "A", probability_update: "+5% to Scenario A", analyst_action: "Signals US deterrence posture strengthening" },
    { severity: "WATCH", title: "Taiwan presidential statement on independence", condition: "President Lai makes explicit independence declaration", scenario_signal: "C", probability_update: "+15% to Scenario C", analyst_action: "Raise to HIGH alert; monitor PLA response within 48 hours" }
  ],
  assumptions: [
    { text: "US maintains Taiwan Relations Act commitments", status: "HOLDING" },
    { text: "No formal Taiwan independence declaration in 2025", status: "HOLDING" },
    { text: "China prioritises economic recovery over military action", status: "HOLDING" },
    { text: "TSMC remains operational and globally critical", status: "HOLDING" }
  ],
  signals: [
    { dot_color: "#f59e0b", text: "PLA Eastern Theatre Command conducts 72-hour exercise", tag: "MILITARY", source: "CSIS", weight: "HIGH", weight_label: "High" },
    { dot_color: "#f59e0b", text: "Xi-Biden communication channel remains open", tag: "DIPLOMATIC", source: "State Dept", weight: "MEDIUM", weight_label: "Medium" },
    { dot_color: "#22c55e", text: "TSMC Arizona fab Phase 2 construction on schedule", tag: "ECONOMIC", source: "Bloomberg", weight: "LOW", weight_label: "Low" },
    { dot_color: "#f59e0b", text: "Taiwan defence budget increased 15% for 2025", tag: "MILITARY", source: "MND Taiwan", weight: "MEDIUM", weight_label: "Medium" }
  ],
  signal_volume: [8, 11, 9, 14, 12, 16, 18, 15, 11, 13, 17, 20, 22, 19],
  market_movements: {
    immediate: [
      { asset: "TSMC (TSM)", direction: "DOWN", target: "-3-5%", note: "Geopolitical risk premium" },
      { asset: "USD/TWD", direction: "UP", target: "+1-2%", note: "Safe haven USD demand" }
    ],
    "30_day": [
      { asset: "Semiconductor ETF (SOXX)", direction: "DOWN", target: "-5-8%", note: "Supply chain concentration risk" },
      { asset: "Gold", direction: "UP", target: "+3-5%", note: "Geopolitical hedge demand" }
    ]
  },
  analyst_actions: [
    "Monitor PLA Eastern Theatre Command exercise frequency",
    "Track TSMC supply chain diversification progress",
    "Watch US-China diplomatic communication cadence",
    "Flag any Taiwan presidential statements on independence"
  ]
};

const conn = await createConnection(DATABASE_URL);

await conn.execute(
  `INSERT INTO strategos_analyses (topic, confidence, effectiveWindowDays, isActive, jsonPayload, markdownFull, createdAt, updatedAt)
   VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
  ["Russia-Ukraine Conflict — Ceasefire Prospects", "MEDIUM", 30, 1, JSON.stringify(ruUkrainePayload),
   `# Russia-Ukraine Conflict — Ceasefire Prospects\n\n**Confidence:** MEDIUM | **Window:** 30 days\n\n## Base Case: Frozen Conflict (45%)\nExhaustion on both sides with no territorial resolution. Frontline movement below 2km/week confirms attrition phase.\n\n## Key Trip-Wires\n- F-16 operational deployment (ACTIVE)\n- Trump-Zelensky direct call (WATCH)\n- Kherson dam reconstruction (WATCH)\n\n## Market Implications\nEuropean energy prices stabilise; grain corridor reopens partially under Scenario A.`]
);
console.log("Inserted Russia-Ukraine analysis");

await conn.execute(
  `INSERT INTO strategos_analyses (topic, confidence, effectiveWindowDays, isActive, jsonPayload, markdownFull, createdAt, updatedAt)
   VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
  ["China-Taiwan Strait — Military Posture Assessment", "LOW", 60, 1, JSON.stringify(chinaPayload),
   `# China-Taiwan Strait — Military Posture Assessment\n\n**Confidence:** LOW | **Window:** 60 days\n\n## Base Case: Status Quo — Elevated Tension (55%)\nPLA exercises continue without crossing median line. US carrier strike group positioning maintains deterrence.\n\n## Key Trip-Wires\n- PLA amphibious exercise — Eastern Theatre (WATCH)\n- USS Ronald Reagan repositioning (WATCH)\n- Taiwan presidential statement on independence (WATCH)\n\n## Market Implications\nTSMC -3-5% on risk premium; semiconductor supply chain concentration risk elevated.`]
);
console.log("Inserted China-Taiwan analysis");

const [rows] = await conn.execute("SELECT id, topic, isActive FROM strategos_analyses ORDER BY id DESC LIMIT 5");
console.log("Current analyses:", rows);

await conn.end();
