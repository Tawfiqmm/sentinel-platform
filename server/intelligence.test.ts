import { describe, it, expect, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

// Mock db helpers
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getAllActiveStrategosAnalyses: vi.fn(),
    getStrategosAnalysisById: vi.fn(),
    getActiveStrategosAnalysis: vi.fn(),
    closeStrategosAnalysis: vi.fn(),
  };
});

import * as db from "./db";

function makeCtx(role: "admin" | "user" | null = null): TrpcContext {
  const user: User | null = role
    ? {
        id: 1,
        openId: "test-open-id",
        name: "Test User",
        email: "test@example.com",
        loginMethod: "manus",
        role,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      }
    : null;
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const mockAnalysis = {
  id: 30002,
  topic: "US-Iran Ceasefire: Strategic Assessment",
  confidence: "MEDIUM" as const,
  effectiveWindowDays: 21,
  isActive: true,
  isClosed: false,
  predictedProbability: null,
  actualOutcome: null,
  calibrationScore: null,
  closedAt: null,
  jsonPayload: {
    topic: "US-Iran Ceasefire",
    scenarios: [{ id: "A", name: "Ceasefire", probability: 35, is_base: true, driver: "d", probability_range_low: 25, probability_range_high: 45, window: "30d", market_implication: "Oil drops" }],
    tripwires: [],
    signals: [],
  },
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("intelligence.listActive", () => {
  beforeEach(() => {
    vi.mocked(db.getAllActiveStrategosAnalyses).mockResolvedValue([mockAnalysis]);
  });

  it("returns all active analyses", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    const result = await caller.intelligence.listActive();
    expect(result).toHaveLength(1);
    expect(result[0].topic).toBe("US-Iran Ceasefire: Strategic Assessment");
    expect(result[0].isActive).toBe(true);
  });
});

describe("intelligence.getById", () => {
  beforeEach(() => {
    vi.mocked(db.getStrategosAnalysisById).mockResolvedValue(mockAnalysis);
  });

  it("returns analysis by ID with calibration fields", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    const result = await caller.intelligence.getById({ id: 30002 });
    expect(result).not.toBeNull();
    expect(result!.id).toBe(30002);
    expect(result!.predictedProbability).toBeNull();
    expect(result!.actualOutcome).toBeNull();
    expect(result!.calibrationScore).toBeNull();
    expect(result!.closedAt).toBeNull();
  });

  it("returns null for non-existent ID", async () => {
    vi.mocked(db.getStrategosAnalysisById).mockResolvedValue(undefined as unknown as typeof mockAnalysis);
    const caller = appRouter.createCaller(makeCtx(null));
    const result = await caller.intelligence.getById({ id: 99999 });
    expect(result).toBeNull();
  });
});

describe("intelligence.close", () => {
  beforeEach(() => {
    vi.mocked(db.closeStrategosAnalysis).mockResolvedValue(undefined);
  });

  it("requires authentication", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    await expect(
      caller.intelligence.close({ id: 30002, predictedProbability: 35, actualOutcome: "Ceasefire held", calibrationScore: 80 })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("closes analysis with calibration data when authenticated", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.intelligence.close({
      id: 30002,
      predictedProbability: 35,
      actualOutcome: "Ceasefire held for 30 days",
      calibrationScore: 80,
    });
    expect(result.success).toBe(true);
    expect(db.closeStrategosAnalysis).toHaveBeenCalledWith(30002, {
      predictedProbability: 35,
      actualOutcome: "Ceasefire held for 30 days",
      calibrationScore: 80,
    });
  });

  it("closes analysis when authenticated as regular user", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    const result = await caller.intelligence.close({
      id: 30002,
      predictedProbability: 35,
      actualOutcome: "Ceasefire held",
      calibrationScore: 75,
    });
    expect(result.success).toBe(true);
  });
});
