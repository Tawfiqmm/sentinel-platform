import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock db module ────────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getAllChannels: vi.fn().mockResolvedValue([
    { id: 1, title: "France 24", description: "News", youtubeUrl: "https://youtube.com/watch?v=abc1234", videoId: "abc1234", position: 1, isActive: true, createdAt: new Date(), updatedAt: new Date() },
  ]),
  getChannelById: vi.fn().mockResolvedValue({ id: 1, title: "France 24", videoId: "abc1234", isActive: true }),
  insertChannel: vi.fn().mockResolvedValue(undefined),
  updateChannel: vi.fn().mockResolvedValue(undefined),
  deleteChannel: vi.fn().mockResolvedValue(undefined),

  getAllMarketStreams: vi.fn().mockResolvedValue([
    { id: 1, title: "S&P 500", description: null, type: "tradingview", symbol: "FOREXCOM:SPXUSD", position: 1, isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { id: 2, title: "Bloomberg TV", description: null, type: "youtube", symbol: "dp8PhLsUcFE", position: 2, isActive: true, createdAt: new Date(), updatedAt: new Date() },
  ]),
  getMarketStreamById: vi.fn().mockResolvedValue({ id: 1, title: "S&P 500", type: "tradingview", symbol: "FOREXCOM:SPXUSD", isActive: true }),
  insertMarketStream: vi.fn().mockResolvedValue(undefined),
  updateMarketStream: vi.fn().mockResolvedValue(undefined),
  deleteMarketStream: vi.fn().mockResolvedValue(undefined),

  getAllXAccounts: vi.fn().mockResolvedValue([
    { id: 1, username: "reuters", displayName: "Reuters", position: 1, isActive: true, createdAt: new Date(), updatedAt: new Date() },
  ]),
  getXAccountById: vi.fn().mockResolvedValue({ id: 1, username: "reuters", displayName: "Reuters", isActive: true }),
  insertXAccount: vi.fn().mockResolvedValue(undefined),
  updateXAccount: vi.fn().mockResolvedValue(undefined),
  deleteXAccount: vi.fn().mockResolvedValue(undefined),

  getCachedTweets: vi.fn().mockResolvedValue([
    {
      id: 1, tweetId: "tweet123", username: "reuters", displayName: "Reuters",
      profileImageUrl: null, text: "Breaking news test", createdAt: new Date(),
      likeCount: 10, retweetCount: 5, replyCount: 2, impressionCount: 1000,
      mediaUrl: null, tweetUrl: "https://x.com/reuters/status/tweet123", fetchedAt: new Date(),
    },
  ]),
  upsertCachedTweets: vi.fn().mockResolvedValue(undefined),
  getLastFetchTime: vi.fn().mockResolvedValue(new Date()), // fresh cache — no API call needed
  setLastFetchTime: vi.fn().mockResolvedValue(undefined),
}));

// ─── Context factories ─────────────────────────────────────────────────────────
function makeCtx(role: "admin" | "user" | null = null): TrpcContext {
  return {
    user: role ? {
      id: 1, openId: "test-user", email: "test@test.com", name: "Test",
      loginMethod: "manus", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date(),
    } : null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ─── Channels ─────────────────────────────────────────────────────────────────
describe("channels router", () => {
  it("list returns channels for public users", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.channels.list();
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("France 24");
  });

  it("add is forbidden for non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.channels.add({ title: "Test", youtubeUrl: "abc1234defg" })).rejects.toThrow("Admin access required");
  });

  it("add succeeds for admin with valid video ID", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.channels.add({ title: "Test Channel", youtubeUrl: "abc1234defg" });
    expect(result.success).toBe(true);
  });

  it("add rejects invalid YouTube URL", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    await expect(caller.channels.add({ title: "Bad", youtubeUrl: "not-a-valid-url-or-id" })).rejects.toThrow();
  });

  it("update succeeds for admin", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.channels.update({ id: 1, data: { title: "Updated" } });
    expect(result.success).toBe(true);
  });

  it("remove is forbidden for regular users", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.channels.remove({ id: 1 })).rejects.toThrow("Admin access required");
  });

  it("toggleActive works for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.channels.toggleActive({ id: 1, isActive: false });
    expect(result.success).toBe(true);
  });
});

// ─── Market Streams ────────────────────────────────────────────────────────────
describe("marketStreams router", () => {
  it("list returns all market streams publicly", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.marketStreams.list();
    expect(result).toHaveLength(2);
    expect(result[0].type).toBe("tradingview");
    expect(result[1].type).toBe("youtube");
  });

  it("add is forbidden for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.marketStreams.add({ title: "Gold", type: "tradingview", symbol: "TVC:GOLD" })).rejects.toThrow("Admin access required");
  });

  it("add succeeds for admin", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.marketStreams.add({ title: "Gold", type: "tradingview", symbol: "TVC:GOLD" });
    expect(result.success).toBe(true);
  });

  it("toggleActive works publicly", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.marketStreams.toggleActive({ id: 1, isActive: false });
    expect(result.success).toBe(true);
  });
});

// ─── X Accounts ───────────────────────────────────────────────────────────────
describe("xAccounts router", () => {
  it("list returns accounts publicly", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.xAccounts.list();
    expect(result).toHaveLength(1);
    expect(result[0].username).toBe("reuters");
  });

  it("add strips @ prefix from username", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const { insertXAccount } = await import("./db");
    await caller.xAccounts.add({ username: "@Bloomberg", displayName: "Bloomberg" });
    expect(vi.mocked(insertXAccount)).toHaveBeenCalledWith(
      expect.objectContaining({ username: "Bloomberg" })
    );
  });

  it("add is forbidden for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.xAccounts.add({ username: "Reuters" })).rejects.toThrow("Admin access required");
  });

  it("remove succeeds for admin", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.xAccounts.remove({ id: 1 });
    expect(result.success).toBe(true);
  });

  it("toggleActive works publicly", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.xAccounts.toggleActive({ id: 1, isActive: false });
    expect(result.success).toBe(true);
  });
});

// ─── Tweets router ────────────────────────────────────────────────────────────
describe("tweets router", () => {
  it("list returns cached tweets publicly (no auth needed)", async () => {
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.tweets.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].username).toBe("reuters");
    expect(result[0].text).toBe("Breaking news test");
  });

  it("list returns empty array when no active accounts", async () => {
    const { getAllXAccounts } = await import("./db");
    vi.mocked(getAllXAccounts).mockResolvedValueOnce([]);
    const caller = appRouter.createCaller(makeCtx());
    const result = await caller.tweets.list();
    expect(result).toEqual([]);
  });

  it("forceRefresh is forbidden for non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.tweets.forceRefresh()).rejects.toThrow("Admin access required");
  });

  it("forceRefresh is forbidden for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeCtx());
    await expect(caller.tweets.forceRefresh()).rejects.toThrow();
  });
});
