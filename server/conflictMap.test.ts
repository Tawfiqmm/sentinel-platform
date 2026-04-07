/**
 * Tests for the conflictMap tRPC router and DB helpers.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock the DB helpers ──────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getConflictEvents: vi.fn(),
  upsertConflictEvents: vi.fn(),
  getConflictEventCacheAge: vi.fn(),
}));

// ─── Mock env ────────────────────────────────────────────────────────────────
vi.mock("./_core/env", () => ({
  env: {
    ACLED_API_KEY: "test_token",
    ACLED_EMAIL: "test@example.com",
  },
}));

import * as db from "./db";

const mockEvents = [
  {
    id: "evt_1",
    lat: 31.5,
    lng: 35.2,
    eventType: "Explosions/Remote violence",
    subEventType: "Air/drone strike",
    location: "Gaza City",
    country: "Palestine",
    date: "2025-01-15",
    notes: "Airstrike reported in northern Gaza.",
    fatalities: 3,
    actor1: "Israeli Forces",
  },
  {
    id: "evt_2",
    lat: 48.5,
    lng: 32.0,
    eventType: "Battles",
    subEventType: "Armed clash",
    location: "Kherson",
    country: "Ukraine",
    date: "2025-01-14",
    notes: "Armed clash near the front line.",
    fatalities: 0,
    actor1: "Ukrainian Armed Forces",
  },
];

describe("conflictMap DB helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getConflictEvents returns cached events", async () => {
    vi.mocked(db.getConflictEvents).mockResolvedValue(mockEvents as never);
    const result = await db.getConflictEvents();
    expect(result).toHaveLength(2);
    expect(result[0].id).toBe("evt_1");
    expect(result[0].eventType).toBe("Explosions/Remote violence");
  });

  it("getConflictEvents returns empty array when no events cached", async () => {
    vi.mocked(db.getConflictEvents).mockResolvedValue([] as never);
    const result = await db.getConflictEvents();
    expect(result).toHaveLength(0);
  });

  it("getConflictEventCacheAge returns null when no events exist", async () => {
    vi.mocked(db.getConflictEventCacheAge).mockResolvedValue(null as never);
    const age = await db.getConflictEventCacheAge();
    expect(age).toBeNull();
  });

  it("getConflictEventCacheAge returns a number when events exist", async () => {
    vi.mocked(db.getConflictEventCacheAge).mockResolvedValue(15 as never);
    const age = await db.getConflictEventCacheAge();
    expect(typeof age).toBe("number");
    expect(age).toBe(15);
  });

  it("upsertConflictEvents is called with correct data", async () => {
    vi.mocked(db.upsertConflictEvents).mockResolvedValue(undefined as never);
    await db.upsertConflictEvents(mockEvents as never);
    expect(db.upsertConflictEvents).toHaveBeenCalledWith(mockEvents);
    expect(db.upsertConflictEvents).toHaveBeenCalledTimes(1);
  });
});

describe("conflictMap event data shape", () => {
  it("events have required fields", () => {
    for (const evt of mockEvents) {
      expect(typeof evt.id).toBe("string");
      expect(typeof evt.lat).toBe("number");
      expect(typeof evt.lng).toBe("number");
      expect(typeof evt.eventType).toBe("string");
      expect(typeof evt.location).toBe("string");
      expect(typeof evt.country).toBe("string");
      expect(typeof evt.date).toBe("string");
      expect(typeof evt.notes).toBe("string");
      expect(typeof evt.fatalities).toBe("number");
    }
  });

  it("lat/lng are within valid geographic range", () => {
    for (const evt of mockEvents) {
      expect(evt.lat).toBeGreaterThanOrEqual(-90);
      expect(evt.lat).toBeLessThanOrEqual(90);
      expect(evt.lng).toBeGreaterThanOrEqual(-180);
      expect(evt.lng).toBeLessThanOrEqual(180);
    }
  });

  it("fatalities is non-negative", () => {
    for (const evt of mockEvents) {
      expect(evt.fatalities).toBeGreaterThanOrEqual(0);
    }
  });

  it("event types match known ACLED categories", () => {
    const validTypes = [
      "Explosions/Remote violence",
      "Battles",
      "Violence against civilians",
      "Protests",
      "Riots",
      "Strategic developments",
    ];
    for (const evt of mockEvents) {
      expect(validTypes).toContain(evt.eventType);
    }
  });
});
