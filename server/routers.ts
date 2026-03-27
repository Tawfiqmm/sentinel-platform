import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { deleteChannel, getAllChannels, getChannelById, insertChannel, updateChannel } from "./db";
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
  // Already a plain video ID (11 chars, no slash or dot)
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    // youtu.be/VIDEO_ID
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("?")[0];
    // youtube.com/watch?v=VIDEO_ID
    const v = url.searchParams.get("v");
    if (v) return v;
    // youtube.com/live/VIDEO_ID or /embed/VIDEO_ID
    const match = url.pathname.match(/\/(live|embed|v)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[2];
  } catch {
    // not a URL
  }
  throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid YouTube URL or video ID" });
}

const channelInput = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  youtubeUrl: z.string().min(1),
  position: z.number().int().min(1).max(4).optional(),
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

  channels: router({
    // Public: list all channels ordered by position
    list: publicProcedure.query(async () => {
      return getAllChannels();
    }),

    // Admin: add a new channel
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

    // Admin: update a channel
    update: adminProcedure
      .input(z.object({ id: z.number(), data: channelInput.partial() }))
      .mutation(async ({ input }) => {
        const { id, data } = input;
        const existing = await getChannelById(id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Channel not found" });
        const updateData: Record<string, unknown> = { ...data };
        if (data.youtubeUrl) {
          updateData.videoId = extractVideoId(data.youtubeUrl);
        }
        await updateChannel(id, updateData as Parameters<typeof updateChannel>[1]);
        return { success: true };
      }),

    // Admin: remove a channel
    remove: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const existing = await getChannelById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Channel not found" });
        await deleteChannel(input.id);
        return { success: true };
      }),

    // Public (any user): toggle isActive on a channel
    toggleActive: publicProcedure
      .input(z.object({ id: z.number(), isActive: z.boolean() }))
      .mutation(async ({ input }) => {
        const existing = await getChannelById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Channel not found" });
        await updateChannel(input.id, { isActive: input.isActive });
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
