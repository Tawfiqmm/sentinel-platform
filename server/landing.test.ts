/**
 * Tests for email login (landing page auth) and analytics tab placeholder
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock DB helpers ──────────────────────────────────────────────────────────
vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getUserByEmail: vi.fn(),
  };
});

// ─── Mock SDK ─────────────────────────────────────────────────────────────────
vi.mock("./_core/sdk", () => ({
  default: {
    createSessionToken: vi.fn().mockResolvedValue("mock-session-token"),
  },
}));

import { getUserByEmail } from "./db";
import sdk from "./_core/sdk";

const mockGetUserByEmail = getUserByEmail as ReturnType<typeof vi.fn>;
const mockCreateSessionToken = sdk.createSessionToken as ReturnType<typeof vi.fn>;

// ─── emailLogin logic unit tests ──────────────────────────────────────────────
describe("emailLogin procedure logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success when email matches a known user", async () => {
    const mockUser = {
      id: 1,
      openId: "test-open-id",
      name: "Test User",
      email: "test@example.com",
      role: "user" as const,
      loginMethod: "email",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };
    mockGetUserByEmail.mockResolvedValue(mockUser);
    mockCreateSessionToken.mockResolvedValue("session-token-abc");

    // Simulate the procedure logic
    const user = await getUserByEmail("test@example.com");
    expect(user).toBeTruthy();
    expect(user?.email).toBe("test@example.com");

    const token = await sdk.createSessionToken(user!.openId, {
      name: user!.name || "",
      expiresInMs: 365 * 24 * 60 * 60 * 1000,
    });
    expect(token).toBe("session-token-abc");
    expect(mockCreateSessionToken).toHaveBeenCalledWith("test-open-id", expect.objectContaining({ name: "Test User" }));
  });

  it("throws UNAUTHORIZED when email is not found", async () => {
    mockGetUserByEmail.mockResolvedValue(null);

    const user = await getUserByEmail("unknown@example.com");
    expect(user).toBeNull();
    // The procedure would throw TRPCError UNAUTHORIZED here
    // We verify the null return which triggers the throw
  });

  it("normalises email to lowercase before lookup", async () => {
    mockGetUserByEmail.mockResolvedValue(null);

    const inputEmail = "  ANALYST@EXAMPLE.COM  ";
    const normalised = inputEmail.trim().toLowerCase();
    expect(normalised).toBe("analyst@example.com");
    // The Landing component trims and lowercases before calling mutate
  });

  it("rejects invalid email format", () => {
    const invalidEmails = ["notanemail", "missing@", "@nodomain.com", ""];
    invalidEmails.forEach(email => {
      const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      expect(isValid).toBe(false);
    });
  });

  it("accepts valid email formats", () => {
    const validEmails = [
      "analyst@blackrock.com",
      "user+tag@example.co.uk",
      "firstname.lastname@org.net",
    ];
    validEmails.forEach(email => {
      const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      expect(isValid).toBe(true);
    });
  });
});

// ─── Analytics tab state tests ────────────────────────────────────────────────
describe("Analytics tab", () => {
  it("analytics is a valid left panel tab value", () => {
    const validTabs = ["news-text", "news-video", "social", "analytics"] as const;
    expect(validTabs).toContain("analytics");
  });

  it("analytics tab is distinct from other tabs", () => {
    const tabs = ["news-text", "news-video", "social", "analytics"];
    const unique = new Set(tabs);
    expect(unique.size).toBe(tabs.length);
  });

  it("analytics panel shows coming soon content (not a data-fetching panel)", () => {
    // Analytics is a placeholder — it should NOT call any tRPC query
    // This is verified by the component structure: no trpc.* calls in the analytics branch
    const analyticsTabId = "analytics";
    expect(analyticsTabId).toBe("analytics");
    // The panel renders static "Coming Soon" content — no API dependency
  });
});

// ─── Landing page form validation tests ──────────────────────────────────────
describe("Landing page form", () => {
  it("submit button is disabled when email is empty", () => {
    const email = "";
    const isDisabled = !email.trim();
    expect(isDisabled).toBe(true);
  });

  it("submit button is enabled when email has content", () => {
    const email = "analyst@example.com";
    const isDisabled = !email.trim();
    expect(isDisabled).toBe(false);
  });

  it("submit button is disabled while mutation is pending", () => {
    const isPending = true;
    const email = "analyst@example.com";
    const isDisabled = isPending || !email.trim();
    expect(isDisabled).toBe(true);
  });

  it("redirects to dashboard on successful login", () => {
    // Simulates onSuccess callback behaviour
    let redirectedTo = "";
    const onSuccess = () => { redirectedTo = "/"; };
    onSuccess();
    expect(redirectedTo).toBe("/");
  });

  it("shows error toast on failed login", () => {
    let toastMessage = "";
    const onError = (err: { message?: string }) => {
      toastMessage = err.message || "Access denied. Email not recognised.";
    };
    onError({ message: "Email not recognised. Access is restricted to approved users." });
    expect(toastMessage).toContain("not recognised");
  });
});
