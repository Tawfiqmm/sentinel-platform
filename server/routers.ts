import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  deleteChannel, getAllChannels, getChannelById, insertChannel, updateChannel,
  deleteMarketStream, getAllMarketStreams, getMarketStreamById, insertMarketStream, updateMarketStream,
  deleteXAccount, getAllXAccounts, getXAccountById, insertXAccount, updateXAccount,
  getCachedTweets, upsertCachedTweets, getLastFetchTime, setLastFetchTime,
  getCachedConflictEvents, upsertConflictEvents, getConflictLastFetch, pruneOldConflictEvents,
  getUserByEmail,
  getAllFlaggedHeadlines, flagHeadline, unflagHeadline,
  setTweetFlagged,
  getNewsletterPrefs, upsertNewsletterPrefs, getAllNewsletterSubscribers,
  getAllUsers, updateUserRole,
  getActiveStrategosAnalysis, getAllActiveStrategosAnalyses, getStrategosAnalysisById,
  getAllStrategosAnalyses, insertStrategosAnalysis, setStrategosAnalysisActive, closeStrategosAnalysis,
} from "./db";
import { COOKIE_NAME } from "@shared/const";
import { callDataApi } from "./_core/dataApi";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { ONE_YEAR_MS } from "@shared/const";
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

// ─── Placeholder STRATEGOS intelligence data ─────────────────────────────────
const STRATEGOS_ANALYSIS = {
  situation: { text: "Escalating multi-front conflict with elevated risk of regional spillover. Energy markets under pressure.", severity: "high" as const },
  scenarios: [
    { id: 1, title: "Ceasefire Negotiation", probability: 22, trend: "up" as const, description: "Back-channel diplomatic contacts reported. US and EU mediators engaged. Requires mutual de-escalation signals." },
    { id: 2, title: "Controlled Escalation", probability: 45, trend: "stable" as const, description: "Both sides maintain current operational tempo. No major territorial shifts. Proxy actors remain active." },
    { id: 3, title: "Regional Spillover", probability: 33, trend: "up" as const, description: "Cross-border incidents increasing. Neighbouring states raising alert levels. Energy infrastructure at risk." },
  ],
  signals: [
    { id: 1, text: "Unusual military logistics activity near northern border crossing", strength: "strong" as const, source: "OSINT", time: "2h ago" },
    { id: 2, text: "Diplomatic back-channel confirmed by two independent sources", strength: "strong" as const, source: "Signals", time: "4h ago" },
    { id: 3, text: "Energy futures spiking — Brent crude +3.2% in pre-market", strength: "medium" as const, source: "Markets", time: "1h ago" },
    { id: 4, text: "Social media blackout reported in contested zone", strength: "medium" as const, source: "OSINT", time: "6h ago" },
    { id: 5, text: "UN Security Council emergency session requested", strength: "weak" as const, source: "Diplomatic", time: "8h ago" },
  ],
  tripWires: [
    { id: 1, text: "Strike on critical infrastructure (power grid / port)", status: "watch" as const },
    { id: 2, text: "Activation of mutual defence clause by regional ally", status: "monitor" as const },
    { id: 3, text: "Oil price breach of $110/bbl sustained for 48h", status: "monitor" as const },
    { id: 4, text: "Mass civilian displacement exceeding 500k in 72h", status: "watch" as const },
  ],
  updatedAt: new Date().toISOString(),
};

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
    emailLogin: publicProcedure
      .input(z.object({ email: z.string().email() }))
      .mutation(async ({ input, ctx }) => {
        const user = await getUserByEmail(input.email);
        if (!user) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Email not recognised. Access is restricted to approved users." });
        }
        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.name || "",
          expiresInMs: ONE_YEAR_MS,
        });
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
        return { success: true, user: { name: user.name, email: user.email } };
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

  // ─── Tweets (X API v2) ─────────────────────────────────────────────────
  tweets: router({
    /**
     * Fetches tweets for all active X accounts.
     * Uses a 5-minute cache: if data is fresh, returns DB rows;
     * otherwise calls X API v2, upserts results, then returns them.
     */
    list: publicProcedure.query(async () => {
      const accounts = await getAllXAccounts();
      // Always normalize to lowercase for consistent DB key matching
      const activeAccounts = accounts
        .filter(a => a.isActive)
        .map(a => ({ ...a, username: a.username.toLowerCase() }));
      if (activeAccounts.length === 0) return [];

      const bearerToken = process.env.X_BEARER_TOKEN;
      if (!bearerToken) return getCachedTweets(activeAccounts.map(a => a.username));

      const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
      const now = Date.now();

      // Check which accounts need a refresh (stale TTL OR empty cache = needs refresh)
      const cachedNow = await getCachedTweets(activeAccounts.map(a => a.username));
      const accountsWithTweets = new Set(cachedNow.map(t => t.username));
      const staleAccounts: string[] = [];
      for (const account of activeAccounts) {
        const lastFetch = await getLastFetchTime(account.username);
        const isEmpty = !accountsWithTweets.has(account.username);
        if (!lastFetch || now - lastFetch.getTime() > CACHE_TTL_MS || isEmpty) {
          staleAccounts.push(account.username);
        }
      }

      // Fetch from X API for stale accounts
      if (staleAccounts.length > 0) {
        try {
          // Step 1: resolve usernames to IDs (batch lookup)
          const usernamesParam = staleAccounts.join(",");
          const usersRes = await fetch(
            `https://api.twitter.com/2/users/by?usernames=${usernamesParam}&user.fields=name,profile_image_url`,
            { headers: { Authorization: `Bearer ${bearerToken}` } }
          );
          const usersJson = await usersRes.json() as { data?: Array<{ id: string; username: string; name: string; profile_image_url?: string }> };
          const xUsers = usersJson.data ?? [];

          // Build a set of usernames that were actually resolved (suspended/deleted accounts won't appear)
          const resolvedUsernames = new Set(xUsers.map(u => u.username.toLowerCase()));

          // Mark accounts that couldn't be resolved with a long TTL so we don't hammer the API
          for (const staleName of staleAccounts) {
            if (!resolvedUsernames.has(staleName.toLowerCase())) {
              console.warn(`[X API] Username not found (suspended/deleted?): ${staleName}`);
              // Set a 30-minute backoff so we don't retry every 5 minutes for dead accounts
              await setLastFetchTime(staleName);
            }
          }

          // Step 2: fetch tweets for each successfully resolved user
          for (const xUser of xUsers) {
            try {
              const tweetsRes = await fetch(
                `https://api.twitter.com/2/users/${xUser.id}/tweets?max_results=8&tweet.fields=created_at,public_metrics&expansions=attachments.media_keys&media.fields=url,preview_image_url,type`,
                { headers: { Authorization: `Bearer ${bearerToken}` } }
              );
              const tweetsJson = await tweetsRes.json() as {
                data?: Array<{
                  id: string;
                  text: string;
                  created_at: string;
                  attachments?: { media_keys?: string[] };
                  public_metrics?: { like_count: number; retweet_count: number; reply_count: number; impression_count: number };
                }>;
                includes?: { media?: Array<{ media_key: string; url?: string; preview_image_url?: string; type: string }> };
              };

              const mediaMap = new Map<string, string>();
              for (const m of tweetsJson.includes?.media ?? []) {
                const mediaUrl = m.url ?? m.preview_image_url ?? "";
                if (mediaUrl) mediaMap.set(m.media_key, mediaUrl);
              }

              const toInsert = (tweetsJson.data ?? []).map(t => {
                const firstMediaKey = t.attachments?.media_keys?.[0];
                const resolvedMediaUrl = firstMediaKey ? (mediaMap.get(firstMediaKey) ?? null) : null;
                return {
                  tweetId: t.id,
                  username: xUser.username.toLowerCase(),
                  displayName: xUser.name,
                  profileImageUrl: xUser.profile_image_url ?? null,
                  text: t.text,
                  createdAt: new Date(t.created_at),
                  likeCount: t.public_metrics?.like_count ?? 0,
                  retweetCount: t.public_metrics?.retweet_count ?? 0,
                  replyCount: t.public_metrics?.reply_count ?? 0,
                  impressionCount: t.public_metrics?.impression_count ?? 0,
                  mediaUrl: resolvedMediaUrl,
                  tweetUrl: `https://x.com/${xUser.username}/status/${t.id}`,
                };
              });

              // Only mark as fetched and cache if we actually got tweets back
              if (toInsert.length > 0) {
                await upsertCachedTweets(toInsert);
                await setLastFetchTime(xUser.username);
              } else {
                // Account exists but has no recent tweets — still set TTL to avoid hammering
                await setLastFetchTime(xUser.username);
                console.warn(`[X API] No tweets returned for ${xUser.username}`);
              }
            } catch (perUserErr) {
              console.error(`[X API] Failed to fetch tweets for ${xUser.username}:`, perUserErr);
              // Continue with other accounts even if one fails
            }
          }
        } catch (err) {
          console.error("[X API] Failed to fetch tweets:", err);
          // Fall through to return whatever is cached
        }
      }

      return getCachedTweets(activeAccounts.map(a => a.username));
    }),

    /** Force-refresh tweets for all active accounts (admin only) */
    forceRefresh: adminProcedure.mutation(async () => {
      const accounts = await getAllXAccounts();
      const activeAccounts = accounts.filter(a => a.isActive);
      const bearerToken = process.env.X_BEARER_TOKEN;
      if (!bearerToken) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "X_BEARER_TOKEN not configured" });

      const usernamesParam = activeAccounts.map(a => a.username).join(",");
      const usersRes = await fetch(
        `https://api.twitter.com/2/users/by?usernames=${usernamesParam}&user.fields=name,profile_image_url`,
        { headers: { Authorization: `Bearer ${bearerToken}` } }
      );
      const usersJson = await usersRes.json() as { data?: Array<{ id: string; username: string; name: string; profile_image_url?: string }> };
      const xUsers = usersJson.data ?? [];

      let totalFetched = 0;
      for (const xUser of xUsers) {
        const tweetsRes = await fetch(
          `https://api.twitter.com/2/users/${xUser.id}/tweets?max_results=8&tweet.fields=created_at,public_metrics`,
          { headers: { Authorization: `Bearer ${bearerToken}` } }
        );
        const tweetsJson = await tweetsRes.json() as {
          data?: Array<{ id: string; text: string; created_at: string; public_metrics?: { like_count: number; retweet_count: number; reply_count: number; impression_count: number } }>;
        };
        const toInsert = (tweetsJson.data ?? []).map(t => ({
          tweetId: t.id,
          username: xUser.username.toLowerCase(),
          displayName: xUser.name,
          profileImageUrl: xUser.profile_image_url ?? null,
          text: t.text,
          createdAt: new Date(t.created_at),
          likeCount: t.public_metrics?.like_count ?? 0,
          retweetCount: t.public_metrics?.retweet_count ?? 0,
          replyCount: t.public_metrics?.reply_count ?? 0,
          impressionCount: t.public_metrics?.impression_count ?? 0,
          mediaUrl: null as string | null,
          tweetUrl: `https://x.com/${xUser.username}/status/${t.id}`,
        }));
        if (toInsert.length > 0) {
          await upsertCachedTweets(toInsert);
          await setLastFetchTime(xUser.username);
          totalFetched += toInsert.length;
        }
      }
      return { success: true, fetched: totalFetched };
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

    setStance: adminProcedure
      .input(z.object({
        id: z.number(),
        stance: z.enum(["neutral", "institutional", "pro-narrative", "official"]),
      }))
      .mutation(async ({ input }) => {
        const existing = await getXAccountById(input.id);
        if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "X account not found" });
        await updateXAccount(input.id, { stance: input.stance as "neutral" | "institutional" | "pro-narrative" | "official" });
        return { success: true };
      }),
  }),

  // ─── Conflict Map (ACLED) ────────────────────────────────────────────────────────────────────────
  conflictMap: router({
    /**
     * Returns conflict events for the map.
     * Uses a 30-minute cache backed by the conflict_events table.
     * Fetches from ACLED API using OAuth Bearer token when cache is stale.
     */
    events: publicProcedure.query(async () => {
      const CACHE_TTL_MS = 30 * 60 * 1000;
      const now = Date.now();
      const lastFetch = await getConflictLastFetch();
      const isFresh = lastFetch && now - lastFetch.getTime() < CACHE_TTL_MS;

      if (!isFresh) {
        const acledKey = process.env.ACLED_API_KEY;
        if (acledKey) {
          try {
            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const dateFrom = thirtyDaysAgo.toISOString().slice(0, 10).replace(/-/g, "/");
            const dateTo = new Date().toISOString().slice(0, 10).replace(/-/g, "/");
            const url = new URL("https://acleddata.com/api/acled/read");
            url.searchParams.set("event_date", dateFrom);
            url.searchParams.set("event_date_where", "BETWEEN");
            url.searchParams.set("event_date_to", dateTo);
            url.searchParams.set("event_type", "Explosions/Remote violence|Battles|Violence against civilians");
            url.searchParams.set("fields", "data_id|event_date|event_type|sub_event_type|actor1|country|location|latitude|longitude|notes|fatalities");
            url.searchParams.set("limit", "500");
            url.searchParams.set("_format", "json");

            const res = await fetch(url.toString(), {
              headers: { "Authorization": `Bearer ${acledKey}` },
            });
            const json = await res.json() as {
              data?: Array<{
                data_id: string; event_date: string; event_type: string;
                sub_event_type: string; actor1: string; country: string;
                location: string; latitude: string; longitude: string;
                notes: string; fatalities: string;
              }>;
            };

            if (json.data && json.data.length > 0) {
              const toInsert = json.data.map(e => ({
                acledId: e.data_id,
                eventDate: e.event_date,
                eventType: e.event_type,
                subEventType: e.sub_event_type || null,
                actor1: e.actor1 || null,
                country: e.country,
                location: e.location,
                lat: e.latitude,
                lng: e.longitude,
                notes: e.notes || "",
                fatalities: parseInt(e.fatalities, 10) || 0,
              }));
              await upsertConflictEvents(toInsert);
              await pruneOldConflictEvents();
              console.log(`[ACLED] Cached ${toInsert.length} conflict events`);
            }
          } catch (err) {
            console.error("[ACLED] Fetch failed:", err);
          }
        } else {
          console.log("[ACLED] ACLED_API_KEY not set — returning cached data only");
        }
      }

      const cached = await getCachedConflictEvents();
      return cached.map(e => ({
        id: String(e.acledId),
        lat: parseFloat(e.lat),
        lng: parseFloat(e.lng),
        eventType: e.eventType,
        subEventType: e.subEventType ?? undefined,
        location: e.location,
        country: e.country,
        date: e.eventDate,
        notes: e.notes ?? "",
        fatalities: e.fatalities,
        actor1: e.actor1 ?? undefined,
      }));
    }),

    /** Admin: force re-fetch from ACLED API bypassing cache */
    forceRefresh: adminProcedure.mutation(async () => {
      const acledKey = process.env.ACLED_API_KEY;
      if (!acledKey) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "ACLED_API_KEY not configured" });
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const dateFrom = thirtyDaysAgo.toISOString().slice(0, 10).replace(/-/g, "/");
      const dateTo = new Date().toISOString().slice(0, 10).replace(/-/g, "/");
      const url = new URL("https://acleddata.com/api/acled/read");
      url.searchParams.set("event_date", dateFrom);
      url.searchParams.set("event_date_where", "BETWEEN");
      url.searchParams.set("event_date_to", dateTo);
      url.searchParams.set("event_type", "Explosions/Remote violence|Battles|Violence against civilians");
      url.searchParams.set("fields", "data_id|event_date|event_type|sub_event_type|actor1|country|location|latitude|longitude|notes|fatalities");
      url.searchParams.set("limit", "500");
      url.searchParams.set("_format", "json");
      const res = await fetch(url.toString(), { headers: { "Authorization": `Bearer ${acledKey}` } });
      const json = await res.json() as { data?: Array<{ data_id: string; event_date: string; event_type: string; sub_event_type: string; actor1: string; country: string; location: string; latitude: string; longitude: string; notes: string; fatalities: string }> };
      if (!json.data) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "ACLED returned no data" });
      const toInsert = json.data.map(e => ({
        acledId: e.data_id, eventDate: e.event_date, eventType: e.event_type,
        subEventType: e.sub_event_type || null, actor1: e.actor1 || null,
        country: e.country, location: e.location, lat: e.latitude, lng: e.longitude,
        notes: e.notes || "", fatalities: parseInt(e.fatalities, 10) || 0,
      }));
      await upsertConflictEvents(toInsert);
      await pruneOldConflictEvents();
      return { success: true, fetched: toInsert.length };
    }),
   }),

  // ─── Market Prices ────────────────────────────────────────────────────────
  marketPrices: router({
    // Returns live prices for Oil, Gold, S&P 500, BTC, EUR/USD
    live: publicProcedure.query(async () => {
      const symbols = [
        { symbol: "CL=F",    label: "Oil",     unit: "USD/bbl" },
        { symbol: "GC=F",    label: "Gold",    unit: "USD/oz" },
        { symbol: "^GSPC",   label: "S&P 500", unit: "pts" },
        { symbol: "BTC-USD", label: "BTC",     unit: "USD" },
        { symbol: "EURUSD=X",label: "EUR/USD", unit: "" },
      ];
      const results = await Promise.allSettled(
        symbols.map(async ({ symbol, label, unit }) => {
          const data = await callDataApi("YahooFinance/get_stock_chart", {
            query: { symbol, interval: "1m", range: "1d" },
          }) as { chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; regularMarketChangePercent?: number; regularMarketChange?: number; currency?: string; previousClose?: number } }> } };
          const meta = data?.chart?.result?.[0]?.meta;
          const price = meta?.regularMarketPrice ?? null;
          const prevClose = (meta as { previousClose?: number })?.previousClose ?? null;
          const change = (price !== null && prevClose !== null) ? price - prevClose : null;
          const changePercent = (change !== null && prevClose !== null && prevClose !== 0) ? (change / prevClose) * 100 : null;
          return {
            symbol,
            label,
            unit,
            price,
            change,
            changePercent,
            currency: (meta as { currency?: string })?.currency ?? "USD",
          };
        })
      );
      return results.map((r, i) =>
        r.status === "fulfilled"
          ? r.value
          : { symbol: symbols[i].symbol, label: symbols[i].label, unit: symbols[i].unit, price: null, change: null, changePercent: null, currency: "USD" }
      );
    }),
    // Returns 1-day intraday price series for sparkline rendering
    sparkline: publicProcedure
      .input(z.object({ symbols: z.array(z.string()).min(1).max(5) }))
      .query(async ({ input }) => {
        const results = await Promise.allSettled(
          input.symbols.map(async (symbol) => {
            const data = await callDataApi("YahooFinance/get_stock_chart", {
              query: { symbol, interval: "5m", range: "1d" },
            }) as { chart?: { result?: Array<{ timestamp?: number[]; indicators?: { quote?: Array<{ close?: (number | null)[] }> }; meta?: { regularMarketPrice?: number } }> } };
            const result = data?.chart?.result?.[0];
            const timestamps = result?.timestamp ?? [];
            const closes = result?.indicators?.quote?.[0]?.close ?? [];
            const points: Array<{ t: number; v: number }> = [];
            for (let i = 0; i < timestamps.length; i++) {
              if (closes[i] != null) points.push({ t: timestamps[i] * 1000, v: closes[i]! });
            }
            return { symbol, points, currentPrice: result?.meta?.regularMarketPrice ?? null };
          })
        );
        return results.map((r, i) =>
          r.status === "fulfilled"
            ? r.value
            : { symbol: input.symbols[i], points: [], currentPrice: null }
        );
      }),
  }),

  // ─── Flagged Headlines ─────────────────────────────────────────────────────────────
  headlines: router({
    flagged: publicProcedure.query(async () => getAllFlaggedHeadlines()),

    flag: protectedProcedure
      .input(z.object({ url: z.string().url(), title: z.string(), source: z.string().optional(), topic: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        await flagHeadline({
          url: input.url,
          title: input.title,
          source: input.source ?? null,
          topic: input.topic ?? null,
          flaggedBy: ctx.user.openId,
        });
        return { success: true };
      }),

    unflag: protectedProcedure
      .input(z.object({ url: z.string() }))
      .mutation(async ({ input }) => {
        await unflagHeadline(input.url);
        return { success: true };
      }),
  }),

  // ─── Tweet Flagging ───────────────────────────────────────────────────────────────
  tweetFlags: router({
    setFlag: protectedProcedure
      .input(z.object({ tweetId: z.string(), isFlagged: z.boolean() }))
      .mutation(async ({ input }) => {
        await setTweetFlagged(input.tweetId, input.isFlagged);
        return { success: true };
      }),
  }),

  // ─── Newsletter Subscriptions ─────────────────────────────────────────────────────
  newsletter: router({
    getPrefs: protectedProcedure.query(async ({ ctx }) => {
      const prefs = await getNewsletterPrefs(ctx.user.id);
      return prefs ?? { topics: [] as string[], frequency: "daily" as const, isActive: false };
    }),

    subscribe: protectedProcedure
      .input(z.object({
        topics: z.array(z.string()),
        frequency: z.enum(["daily", "twice_weekly", "weekly", "off"]),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await upsertNewsletterPrefs({
          userId: ctx.user.id,
          topics: input.topics,
          frequency: input.frequency,
          isActive: input.isActive ?? true,
        });
        return { success: true };
      }),

    savePrefs: protectedProcedure
      .input(z.object({
        topics: z.array(z.string()),
        frequency: z.enum(["daily", "twice_weekly", "weekly", "off"]),
      }))
      .mutation(async ({ input, ctx }) => {
        await upsertNewsletterPrefs({
          userId: ctx.user.id,
          topics: input.topics,
          frequency: input.frequency,
          isActive: input.frequency !== "off",
        });
        return { success: true };
      }),

    unsubscribe: protectedProcedure.mutation(async ({ ctx }) => {
      await upsertNewsletterPrefs({
        userId: ctx.user.id,
        topics: [],
        frequency: "off",
        isActive: false,
      });
      return { success: true };
    }),

    listSubscribers: adminProcedure.query(async () => getAllNewsletterSubscribers()),
  }),

  // ─── Intelligence / STRATEGOS ────────────────────────────────────────────────
  intelligence: router({
    /** Returns a single active analysis (first by date) — legacy compat */
    getAnalysis: publicProcedure.query(async () => {
      const row = await getActiveStrategosAnalysis();
      if (!row) return null;
      return {
        id: row.id,
        topic: row.topic,
        confidence: row.confidence,
        effectiveWindowDays: row.effectiveWindowDays,
        isActive: row.isActive,
        isClosed: row.isClosed,
        payload: row.jsonPayload as Record<string, unknown>,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    }),
    /** Returns ALL currently active analyses for multi-corridor display */
    listActive: publicProcedure.query(async () => {
      const rows = await getAllActiveStrategosAnalyses();
      return rows.map(row => ({
        id: row.id,
        topic: row.topic,
        confidence: row.confidence,
        effectiveWindowDays: row.effectiveWindowDays,
        isActive: row.isActive,
        isClosed: row.isClosed,
        payload: row.jsonPayload as Record<string, unknown>,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
    }),
    /** Returns a single analysis by ID */
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const row = await getStrategosAnalysisById(input.id);
        if (!row) return null;
        return {
          id: row.id,
          topic: row.topic,
          confidence: row.confidence,
          effectiveWindowDays: row.effectiveWindowDays,
          isActive: row.isActive,
          isClosed: row.isClosed,
          predictedProbability: row.predictedProbability,
          actualOutcome: row.actualOutcome,
          calibrationScore: row.calibrationScore,
          closedAt: row.closedAt,
          payload: row.jsonPayload as Record<string, unknown>,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        };
      }),
    /** Intel Chat — wired to STRATEGOS AI with dynamic analysis context */
    chat: protectedProcedure
      .input(z.object({
        message: z.string().min(1).max(2000),
        analysisId: z.number().optional(),
        history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).optional(),
      }))
      .mutation(async ({ input }) => {
        const { invokeLLM } = await import("./_core/llm");
        // Load the specific analysis if provided, otherwise fall back to first active
        let row = input.analysisId ? await getStrategosAnalysisById(input.analysisId) : null;
        if (!row) row = await getActiveStrategosAnalysis();
        const payload = row?.jsonPayload as Record<string, unknown> | undefined;
        const scenarios = (payload?.scenarios as Array<{ id: string; name: string; probability: number }> | undefined) ?? [];
        const tripwires = (payload?.tripwires as Array<{ severity: string; title: string }> | undefined) ?? [];
        const signals = (payload?.signals as Array<{ text: string; weight: string }> | undefined) ?? [];
        const topic = row?.topic ?? "Active Geopolitical Analysis";
        const confidence = row?.confidence ?? "MEDIUM";
        const fulcrumConstraint = (payload?.fulcrum_constraint as string | undefined) ?? "";
        const scenarioContext = scenarios.length > 0
          ? scenarios.map(s => `  - Scenario ${s.id}: ${s.name} (${s.probability}%)`).join("\n")
          : "  No scenarios loaded";
        const tripwireContext = tripwires.length > 0
          ? tripwires.slice(0, 3).map(t => `  - [${t.severity}] ${t.title}`).join("\n")
          : "  No active trip-wires";
        const signalContext = signals.length > 0
          ? signals.slice(0, 4).map(s => `  - ${s.text} [${s.weight}]`).join("\n")
          : "  No signals loaded";
        const systemPrompt = `You are STRATEGOS, an advanced geopolitical intelligence analyst embedded in the Sentinel platform.
You are currently analysing: ${topic}
Confidence level: ${confidence}
${fulcrumConstraint ? `Fulcrum constraint: ${fulcrumConstraint}` : ""}

Scenario probabilities:
${scenarioContext}

Active trip-wires:
${tripwireContext}

Latest signals:
${signalContext}

Provide concise, analytical responses grounded in the above context. Use precise language. Cite specific scenarios and trip-wires when relevant. Avoid speculation beyond available signals. Keep responses under 200 words. Format as plain prose — no bullet points unless listing specific items.`;
        const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
          { role: "system", content: systemPrompt },
          ...(input.history ?? []).map(h => ({ role: h.role as "user" | "assistant", content: h.content as string })),
          { role: "user", content: input.message },
        ];
        const res = await invokeLLM({ messages });
        const rawContent = res.choices?.[0]?.message?.content;
        const reply = typeof rawContent === "string" ? rawContent : (Array.isArray(rawContent) ? rawContent.map((c: { type: string; text?: string }) => c.type === "text" ? (c.text ?? "") : "").join("") : "No response from intelligence engine.");
        return { reply };
      }),
    /** Close an analysis and record calibration outcome */
    close: protectedProcedure
      .input(z.object({
        id: z.number(),
        predictedProbability: z.number().int().min(0).max(100),
        actualOutcome: z.string().min(1).max(500),
        calibrationScore: z.number().int().min(0).max(100),
      }))
      .mutation(async ({ input }) => {
        await closeStrategosAnalysis(input.id, {
          predictedProbability: input.predictedProbability,
          actualOutcome: input.actualOutcome,
          calibrationScore: input.calibrationScore,
        });
        return { success: true };
      }),
  }),

  // ─── Admin: Users ─────────────────────────────────────────────────────────────────
  adminUsers: router({
    list: adminProcedure.query(async () => getAllUsers()),
    setRole: adminProcedure
      .input(z.object({ userId: z.number(), role: z.enum(["user", "admin"]) }))
      .mutation(async ({ input }) => {
        await updateUserRole(input.userId, input.role);
        return { success: true };
      }),
  }),

   // ─── Admin: STRATEGOS Analyses ────────────────────────────────────────────────────
  adminStrategos: router({
    list: adminProcedure.query(async () => getAllStrategosAnalyses()),
    setActive: adminProcedure
      .input(z.object({ id: z.number(), isActive: z.boolean() }))
      .mutation(async ({ input }) => {
        await setStrategosAnalysisActive(input.id, input.isActive);
        return { success: true };
      }),
    add: adminProcedure
      .input(z.object({
        topic: z.string().min(1).max(255),
        confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
        effectiveWindowDays: z.number().int().min(1).max(365),
        jsonPayload: z.record(z.string(), z.unknown()),
        markdownFull: z.string().optional(),
        isActive: z.boolean().default(false),
      }))
      .mutation(async ({ input }) => {
        await insertStrategosAnalysis({
          topic: input.topic,
          confidence: input.confidence,
          effectiveWindowDays: input.effectiveWindowDays,
          jsonPayload: input.jsonPayload,
          markdownFull: input.markdownFull ?? null,
          isActive: input.isActive,
        });
        return { success: true };
      }),
  }),

  // ─── News Feed (Google News RSS) ────────────────────────────────────────────────────
  newsFeed: router({
    // Returns latest headlines from Google News RSS for a given topic
    headlines: publicProcedure
      .input(z.object({ topic: z.string().default("world"), limit: z.number().int().min(1).max(50).default(20) }))
      .query(async ({ input }) => {
        const topicMap: Record<string, string> = {
          world:      "https://news.google.com/rss/headlines/section/topic/WORLD",
          business:   "https://news.google.com/rss/headlines/section/topic/BUSINESS",
          technology: "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY",
          science:    "https://news.google.com/rss/headlines/section/topic/SCIENCE",
          health:     "https://news.google.com/rss/headlines/section/topic/HEALTH",
          mideast:    "https://news.google.com/rss/search?q=middle+east+conflict&hl=en-US&gl=US&ceid=US:en",
          ukraine:    "https://news.google.com/rss/search?q=ukraine+war&hl=en-US&gl=US&ceid=US:en",
        };
        const feedUrl = topicMap[input.topic] ?? topicMap.world;
        const res = await fetch(feedUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
        if (!res.ok) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to fetch news feed" });
        const xml = await res.text();
        // Parse RSS items from XML
        const items: Array<{ title: string; link: string; pubDate: string; source: string }> = [];
        const itemRegex = /<item[^>]*>([\s\S]*?)<\/item>/g;
        let match;
        while ((match = itemRegex.exec(xml)) !== null && items.length < input.limit) {
          const block = match[1];
          const title = (/<title[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title[^>]*>([^<]*)<\/title>/).exec(block);
          const link  = (/<link[^>]*>([^<]*)<\/link>|<link[^>]*\/>/).exec(block);
          const pubDate = (/<pubDate>([^<]*)<\/pubDate>/).exec(block);
          const source = (/<source[^>]*>([^<]*)<\/source>|<source[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/source>/).exec(block);
          const rawTitle = title?.[1] ?? title?.[2] ?? "";
          // Strip " - Source Name" suffix Google News appends
          const cleanTitle = rawTitle.replace(/ - [^-]+$/, "").trim();
          if (cleanTitle) {
            items.push({
              title: cleanTitle,
              link: link?.[1]?.trim() ?? "",
              pubDate: pubDate?.[1]?.trim() ?? "",
              source: source?.[1] ?? source?.[2] ?? "",
            });
          }
        }
        return { topic: input.topic, items };
      }),
  }),
});
export type AppRouter = typeof appRouter;
