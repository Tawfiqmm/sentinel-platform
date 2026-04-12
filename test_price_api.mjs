import { createConnection } from "/home/ubuntu/youtube_live_viewer/node_modules/mysql2/promise.js";

// Read env from process
const FORGE_URL = process.env.BUILT_IN_FORGE_API_URL;
const FORGE_KEY = process.env.BUILT_IN_FORGE_API_KEY;

console.log("FORGE_URL:", FORGE_URL ? FORGE_URL.substring(0, 50) : "MISSING");
console.log("FORGE_KEY:", FORGE_KEY ? FORGE_KEY.substring(0, 20) + "..." : "MISSING");

if (!FORGE_URL || !FORGE_KEY) {
  console.error("Missing env vars");
  process.exit(1);
}

const baseUrl = FORGE_URL.endsWith("/") ? FORGE_URL : `${FORGE_URL}/`;
const fullUrl = new URL("webdevtoken.v1.WebDevService/CallApi", baseUrl).toString();

console.log("Calling:", fullUrl);

try {
  const response = await fetch(fullUrl, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "connect-protocol-version": "1",
      authorization: `Bearer ${FORGE_KEY}`,
    },
    body: JSON.stringify({
      apiId: "YahooFinance/get_stock_chart",
      query: { symbol: "CL=F", interval: "1m", range: "1d", includeAdjustedClose: false },
    }),
  });

  console.log("Status:", response.status, response.statusText);
  const text = await response.text();
  console.log("Raw response (first 500 chars):", text.substring(0, 500));

  if (response.ok) {
    const payload = JSON.parse(text);
    if (payload.jsonData) {
      const data = JSON.parse(payload.jsonData);
      const meta = data?.chart?.result?.[0]?.meta;
      console.log("Price:", meta?.regularMarketPrice);
      console.log("Change%:", meta?.regularMarketChangePercent);
    }
  }
} catch (e) {
  console.error("Error:", e.message);
}
