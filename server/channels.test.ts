import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

// Mock db module
vi.mock("./db", () => ({
  getAllChannels: vi.fn().mockResolvedValue([
    {
      id: 1,
      title: "Al Jazeera English",
      description: "Live news",
      youtubeUrl: "https://www.youtube.com/watch?v=F-POzpGRBNI",
      videoId: "F-POzpGRBNI",
      position: 1,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]),
  getChannelById: vi.fn().mockResolvedValue({
    id: 1,
    title: "Al Jazeera English",
    description: "Live news",
    youtubeUrl: "https://www.youtube.com/watch?v=F-POzpGRBNI",
    videoId: "F-POzpGRBNI",
    position: 1,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  insertChannel: vi.fn().mockResolvedValue(undefined),
  updateChannel: vi.fn().mockResolvedValue(undefined),
  deleteChannel: vi.fn().mockResolvedValue(undefined),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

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
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("channels.list", () => {
  it("returns channels for unauthenticated users", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    const result = await caller.channels.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result[0].title).toBe("Al Jazeera English");
  });
});

describe("channels.add", () => {
  it("throws UNAUTHORIZED when not logged in", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    await expect(
      caller.channels.add({ title: "Test", youtubeUrl: "https://youtube.com/watch?v=abcdefghijk" })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(
      caller.channels.add({ title: "Test", youtubeUrl: "https://youtube.com/watch?v=abcdefghijk" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows admin to add a channel", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.channels.add({
      title: "Test Channel",
      youtubeUrl: "https://www.youtube.com/watch?v=abcdefghijk",
      position: 2,
    });
    expect(result.success).toBe(true);
  });

  it("throws BAD_REQUEST for invalid YouTube URL", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    await expect(
      caller.channels.add({ title: "Test", youtubeUrl: "not-a-valid-url" })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("channels.remove", () => {
  it("throws FORBIDDEN for non-admin", async () => {
    const caller = appRouter.createCaller(makeCtx("user"));
    await expect(caller.channels.remove({ id: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows admin to remove a channel", async () => {
    const caller = appRouter.createCaller(makeCtx("admin"));
    const result = await caller.channels.remove({ id: 1 });
    expect(result.success).toBe(true);
  });
});

describe("channels.toggleActive", () => {
  it("allows any user to toggle active state", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    const result = await caller.channels.toggleActive({ id: 1, isActive: false });
    expect(result.success).toBe(true);
  });
});
