import mysql from "/home/ubuntu/youtube_live_viewer/node_modules/.pnpm/mysql2@3.15.1/node_modules/mysql2/promise.js";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL not set"); process.exit(1); }

const conn = await mysql.createConnection(url);

const payload = {
  topic: "US-Iran Ceasefire: Strategic Assessment",
  confidence: "MEDIUM",
  effective_window_days: 10,
  updated_at: "2026-04-08T18:10:44Z",
  fulcrum_constraint: "Whether Pezeshkian controls IRGC operational decisions",
  methodology_note: "6-step STRATEGOS · bias-corrected · Bayesian updated",
  source_bias: { pro_narrative: 60, neutral: 22, anti_narrative: 18 },
  scenarios: [
    {
      id: "B",
      name: "Frozen Fragility",
      driver: "Ceasefire collapses on extension",
      probability: 41,
      probability_range_low: 30,
      probability_range_high: 52,
      window: "30 days",
      is_base: true,
      market_implication: "Crude $88-95 → · Gold elevated ↑ · Energy hedge maintained",
      plot_type: "CYCLES",
      phase: "GPT_DOMINANT"
    },
    {
      id: "C",
      name: "Preemptive Rupture",
      driver: "IRGC acts unilaterally before deal is formalised",
      probability: 33,
      probability_range_low: 20,
      probability_range_high: 48,
      window: "14 days",
      is_base: false,
      market_implication: "Crude $110-120 ↑ · Gold $3,400+ ↑ · GCC Equities -5 to -8%",
      plot_type: "SHOCK",
      phase: "CRISIS"
    },
    {
      id: "A",
      name: "Structured Transition",
      driver: "Deal formalised with IAEA access and sanctions pathway",
      probability: 26,
      probability_range_low: 14,
      probability_range_high: 38,
      window: "45 days",
      is_base: false,
      market_implication: "Crude $75-82 ↓ · Gold $3,050 ↓ · Risk-on rally in GCC",
      plot_type: "RESOLUTION",
      phase: "STABILISATION"
    }
  ],
  tripwires: [
    {
      severity: "CRITICAL",
      title: "IRGC operational movement detected",
      condition: "IRGC announces extension of naval exercises or missile unit repositioning",
      scenario_signal: "C",
      probability_update: "C rises to 65% · B drops to 25% · A drops to 10%",
      analyst_action: "Activate Hormuz contingency · alert Gulf state partners · ceasefire collapse 72-96h"
    },
    {
      severity: "WATCH",
      title: "Sanctions pathway stalls",
      condition: "US Congress blocks OFAC waiver or Treasury delays sanctions relief",
      scenario_signal: "B",
      probability_update: "B rises to 55% · A drops to 15% · C unchanged",
      analyst_action: "Monitor Congressional vote schedule · flag to sovereign fund risk desk"
    },
    {
      severity: "POSITIVE",
      title: "IAEA access confirmed",
      condition: "IAEA Director General confirms inspector access to Fordow or Natanz",
      scenario_signal: "A",
      probability_update: "A rises to 42% · B drops to 32% · C drops to 26%",
      analyst_action: "Begin reducing energy hedge · flag GCC equity re-entry window"
    }
  ],
  assumptions: [
    { text: "Pezeshkian controls IRGC operational decisions", status: "FRAGILE" },
    { text: "Trump prioritises deal narrative over Israeli alliance", status: "FRAGILE" },
    { text: "Gulf/China economic pressure sustains compliance", status: "MEDIUM" },
    { text: "Oman channel remains operational as back-channel", status: "SOLID" }
  ],
  alternate_branches: [
    {
      label: "Branch 1",
      title: "IRGC operates independently of Pezeshkian",
      probabilities: { A: 10, B: 25, C: 65 }
    },
    {
      label: "Branch 2",
      title: "Trump breaks ceasefire to back Israel",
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
    { dot_color: "green", text: "US-Iran ceasefire confirmed — Trump signals sanctions discussion pathway", tag: "PE", source: "Reuters", weight: "1.0", weight_label: "ANCHOR" },
    { dot_color: "green", text: "Oman back-channel confirmed by two independent diplomatic sources", tag: "DIP", source: "FT", weight: "0.9", weight_label: "HIGH" },
    { dot_color: "amber", text: "IRGC naval exercises extended 72h beyond scheduled end", tag: "MIL", source: "OSINT", weight: "0.7", weight_label: "MEDIUM" },
    { dot_color: "amber", text: "Energy futures spiking — Brent crude +3.2% in pre-market", tag: "MKT", source: "Bloomberg", weight: "0.6", weight_label: "MEDIUM" },
    { dot_color: "red", text: "Social media blackout reported in Khuzestan province", tag: "OSINT", source: "NetBlocks", weight: "0.5", weight_label: "LOW" },
    { dot_color: "blue", text: "UN Security Council emergency session requested by France", tag: "DIP", source: "UN", weight: "0.4", weight_label: "LOW" }
  ],
  signal_volume: [22, 30, 28, 38, 42, 35, 50, 55, 48, 60, 58, 65, 80, 88, 100, 95],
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
  await conn.execute(
    `INSERT INTO strategos_analyses (topic, confidence, effectiveWindowDays, isActive, jsonPayload, markdownFull)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      "US-Iran Ceasefire: Strategic Assessment",
      "MEDIUM",
      10,
      true,
      JSON.stringify(payload),
      "# US-Iran Ceasefire: Strategic Assessment\n\nFull STRATEGOS analysis — see JSON payload for structured data."
    ]
  );
  console.log("Seeded US-Iran analysis successfully");
} catch (e) {
  console.error("Seed failed:", e.message);
} finally {
  await conn.end();
}
