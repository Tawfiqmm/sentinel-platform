import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  deleteChannel, getAllChannels, getChannelById, insertChannel, updateChannel,
  deleteMarketStream, getAllMarketStreams, getMarketStreamById, insertMarketStream, updateMarketStream,
  deleteXAccount, getAllXAccounts, getXAccountById, insertXAccount, updateXAccount,
} from "./db";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

// Admin-only middleware
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

// Helper: extract YouTube video ID from various URL formats
function extractVideoId(input: string): string {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("?")[0];
    const v = url.searchParams.get("v");
    if (v) return v;
    const match = url.pathname.match(/\/(live|embed|v)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[2];
  } catch { /* not a URL */ }
  throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid YouTube URL or video ID" });
}

const channelInput = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  youtubeUrl: z.string().min(1),
  position: z.number().int().min(1).max(10).optional(),
  isActive: z.boolean().optional(),
});

const marketStreamInput = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  type: z.enum(["tradingview", "youtube"]),
  symbol: z.string().min(1).max(255),
  position: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

const xAccountInput = z.object({
  username: z.string().min(1).max(100),
  displayName: z.string().max(255).optional(),
  position: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── News Channels ────────────────────────────────────────────────────────
  channels: router({
    list: publicProcedure.query(async () => getAllChannels()),

    add: adminProcedure.input(channelInput).mutation(async ({ input }) => {
      const videoId = extractVideoId(input.youtubeUrl);
      const allChannels = await getAllChannels();
      const position = input.position ?? (allChannels.length + 1);
      await insertChannel({
        title: input.title,
        description: input.description ?? null,
        youtubeUrl: input.youtubeUrl,
        videoId,
        position,
        isActive: input.isActive ?? true,
      });
      return { success: true };
    }),

    update: adminProcedure
      .input(z.object({ id: z.number(), data: channelInput.partial() }))
      .mutation(async ({ input }) => {
        const existing = await getChannelById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Channel not found" });
        const updateData: Record<string, unknown> = { ...input.data };
        if (input.data.youtubeUrl) updateData.videoId = extractVideoId(input.data.youtubeUrl);
        await updateChannel(input.id, updateData as Parameters<typeof updateChannel>[1]);
        return { success: true };
      }),

    remove: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const existing = await getChannelById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Channel not found" });
        await deleteChannel(input.id);
        return { success: true };
      }),

    toggleActive: publicProcedure
      .input(z.object({ id: z.number(), isActive: z.boolean() }))
      .mutation(async ({ input }) => {
        const existing = await getChannelById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Channel not found" });
        await updateChannel(input.id, { isActive: input.isActive });
        return { success: true };
      }),
  }),

  // ─── Market Streams ───────────────────────────────────────────────────────
  marketStreams: router({
    list: publicProcedure.query(async () => getAllMarketStreams()),

    add: adminProcedure.input(marketStreamInput).mutation(async ({ input }) => {
      const all = await getAllMarketStreams();
      const position = input.position ?? (all.length + 1);
      await insertMarketStream({
        title: input.title,
        description: input.description ?? null,
        type: input.type,
        symbol: input.symbol,
        position,
        isActive: input.isActive ?? true,
      });
      return { success: true };
    }),

    update: adminProcedure
      .input(z.object({ id: z.number(), data: marketStreamInput.partial() }))
      .mutation(async ({ input }) => {
        const existing = await getMarketStreamById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Market stream not found" });
        await updateMarketStream(input.id, input.data as Parameters<typeof updateMarketStream>[1]);
        return { success: true };
      }),

    remove: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const existing = await getMarketStreamById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Market stream not found" });
        await deleteMarketStream(input.id);
        return { success: true };
      }),

    toggleActive: publicProcedure
      .input(z.object({ id: z.number(), isActive: z.boolean() }))
      .mutation(async ({ input }) => {
        const existing = await getMarketStreamById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Market stream not found" });
        await updateMarketStream(input.id, { isActive: input.isActive });
        return { success: true };
      }),
  }),

  // ─── X Accounts ──────────────────────────────────────────────────────────
  xAccounts: router({
    list: publicProcedure.query(async () => getAllXAccounts()),

    add: adminProcedure.input(xAccountInput).mutation(async ({ input }) => {
      const all = await getAllXAccounts();
      const position = input.position ?? (all.length + 1);
      await insertXAccount({
        username: input.username.replace(/^@/, ""),
        displayName: input.displayName ?? null,
        position,
        isActive: input.isActive ?? true,
      });
      return { success: true };
    }),

    update: adminProcedure
      .input(z.object({ id: z.number(), data: xAccountInput.partial() }))
      .mutation(async ({ input }) => {
        const existing = await getXAccountById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "X account not found" });
        const data = { ...input.data };
        if (data.username) data.username = data.username.replace(/^@/, "");
        await updateXAccount(input.id, data as Parameters<typeof updateXAccount>[1]);
        return { success: true };
      }),

    remove: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const existing = await getXAccountById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "X account not found" });
        await deleteXAccount(input.id);
        return { success: true };
      }),

    toggleActive: publicProcedure
      .input(z.object({ id: z.number(), isActive: z.boolean() }))
      .mutation(async ({ input }) => {
        const existing = await getXAccountById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "X account not found" });
        await updateXAccount(input.id, { isActive: input.isActive });
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
