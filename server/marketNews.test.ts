import { describe, it, expect, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock callDataApi ─────────────────────────────────────────────────────────
vi.mock("./_core/dataApi", () => ({
  callDataApi: vi.fn(),
}));

import { callDataApi } from "./_core/dataApi";
const mockCallDataApi = vi.mocked(callDataApi);

// ─── Mock DB helpers (required by routers.ts imports) ─────────────────────────
vi.mock("./db", () => ({
  getAllChannels: vi.fn().mockResolvedValue([]),
  getChannelById: vi.fn().mockResolvedValue(null),
  insertChannel: vi.fn().mockResolvedValue(undefined),
  updateChannel: vi.fn().mockResolvedValue(undefined),
  deleteChannel: vi.fn().mockResolvedValue(undefined),
  getAllMarketStreams: vi.fn().mockResolvedValue([]),
  getMarketStreamById: vi.fn().mockResolvedValue(null),
  insertMarketStream: vi.fn().mockResolvedValue(undefined),
  updateMarketStream: vi.fn().mockResolvedValue(undefined),
  deleteMarketStream: vi.fn().mockResolvedValue(undefined),
  getAllXAccounts: vi.fn().mockResolvedValue([]),
  getXAccountById: vi.fn().mockResolvedValue(null),
  insertXAccount: vi.fn().mockResolvedValue(undefined),
  updateXAccount: vi.fn().mockResolvedValue(undefined),
  deleteXAccount: vi.fn().mockResolvedValue(undefined),
  getCachedTweets: vi.fn().mockResolvedValue([]),
  upsertCachedTweets: vi.fn().mockResolvedValue(undefined),
  getLastFetchTime: vi.fn().mockResolvedValue(null),
  setLastFetchTime: vi.fn().mockResolvedValue(undefined),
  getCachedConflictEvents: vi.fn().mockResolvedValue([]),
  upsertConflictEvents: vi.fn().mockResolvedValue(undefined),
  getConflictLastFetch: vi.fn().mockResolvedValue(null),
  pruneOldConflictEvents: vi.fn().mockResolvedValue(undefined),
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────
function makeCtx(role?: "admin" | "user"): TrpcContext {
  const req = { headers: {}, cookies: {} } as unknown as TrpcContext["req"];
  const res = { cookie: vi.fn(), clearCookie: vi.fn() } as unknown as TrpcContext["res"];
  const user = role
    ? { id: 1, openId: "test", name: "Test", email: "test@test.com", loginMethod: "google" as const, role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }
    : null;
  return { req, res, user };
}

// ─── marketPrices.live ────────────────────────────────────────────────────────
describe("marketPrices.live", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns price data for all 5 symbols when API succeeds", async () => {
    mockCallDataApi.mockResolvedValue({
      chart: {
        result: [{
          meta: {
            regularMarketPrice: 85.42,
            regularMarketChange: 1.23,
            regularMarketChangePercent: 1.46,
            currency: "USD",
          },
        }],
      },
    });

    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.marketPrices.live();

    expect(result).toHaveLength(5);
    expect(result[0].label).toBe("Oil");
    expect(result[0].price).toBe(85.42);
    expect(result[0].changePercent).toBe(1.46);
  });

  it("returns null price for a symbol when API fails", async () => {
    mockCallDataApi
      .mockResolvedValueOnce({ chart: { result: [{ meta: { regularMarketPrice: 85.42, regularMarketChange: 1.23, regularMarketChangePercent: 1.46, currency: "USD" } }] } })
      .mockRejectedValue(new Error("API error"));

    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.marketPrices.live();

    expect(result[0].price).toBe(85.42);
    // Remaining symbols that failed should have null price
    expect(result[1].price).toBeNull();
  });

  it("returns all 5 symbols with correct labels", async () => {
    mockCallDataApi.mockResolvedValue({ chart: { result: [{ meta: { regularMarketPrice: 100, regularMarketChange: 0, regularMarketChangePercent: 0, currency: "USD" } }] } });

    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.marketPrices.live();

    const labels = result.map(r => r.label);
    expect(labels).toContain("Oil");
    expect(labels).toContain("Gold");
    expect(labels).toContain("S&P 500");
    expect(labels).toContain("BTC");
    expect(labels).toContain("EUR/USD");
  });

  it("is publicly accessible without authentication", async () => {
    mockCallDataApi.mockResolvedValue({ chart: { result: [{ meta: { regularMarketPrice: 100, regularMarketChange: 0, regularMarketChangePercent: 0 } }] } });
    const caller = appRouter.createCaller(makeCtx()); // no user
    await expect(caller.marketPrices.live()).resolves.toBeDefined();
  });
});

// ─── newsFeed.headlines ───────────────────────────────────────────────────────
describe("newsFeed.headlines", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Google News</title>
    <item>
      <title><![CDATA[Ceasefire talks resume in Gaza - BBC News]]></title>
      <link>https://news.google.com/rss/articles/abc123</link>
      <pubDate>Mon, 07 Apr 2026 06:00:00 GMT</pubDate>
      <source>BBC News</source>
    </item>
    <item>
      <title><![CDATA[Oil prices rise on supply concerns - Reuters]]></title>
      <link>https://news.google.com/rss/articles/def456</link>
      <pubDate>Mon, 07 Apr 2026 05:30:00 GMT</pubDate>
      <source>Reuters</source>
    </item>
  </channel>
</rss>`;

  it("parses RSS headlines and strips source suffix from title", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => sampleRss,
    } as unknown as Response);

    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.newsFeed.headlines({ topic: "world", limit: 20 });

    expect(result.topic).toBe("world");
    expect(result.items.length).toBe(2);
    // Source suffix should be stripped
    expect(result.items[0].title).toBe("Ceasefire talks resume in Gaza");
    expect(result.items[1].title).toBe("Oil prices rise on supply concerns");
  });

  it("respects the limit parameter", async () => {
    // Generate RSS with 10 items
    const items = Array.from({ length: 10 }, (_, i) => `
      <item>
        <title><![CDATA[Headline ${i + 1} - Source]]></title>
        <link>https://example.com/${i}</link>
        <pubDate>Mon, 07 Apr 2026 06:00:00 GMT</pubDate>
        <source>Source</source>
      </item>`).join("");
    const rss = `<rss><channel>${items}</channel></rss>`;

    global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => rss } as unknown as Response);

    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.newsFeed.headlines({ topic: "world", limit: 3 });

    expect(result.items.length).toBe(3);
  });

  it("throws INTERNAL_SERVER_ERROR when fetch fails", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 503 } as unknown as Response);

    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.newsFeed.headlines({ topic: "world", limit: 20 }))
      .rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("uses correct feed URL for mideast topic", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => "<rss><channel></channel></rss>" } as unknown as Response);

    const caller = appRouter.createCaller(makeCtx());
    await caller.newsFeed.headlines({ topic: "mideast", limit: 5 });

    const calledUrl = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(calledUrl).toContain("middle+east");
  });

  it("is publicly accessible without authentication", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => "<rss><channel></channel></rss>" } as unknown as Response);
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.newsFeed.headlines({ topic: "world", limit: 5 })).resolves.toBeDefined();
  });
});
