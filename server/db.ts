import { and, desc, eq, gte, lt, inArray, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  cachedTweets, InsertCachedTweet,
  channels, InsertChannel,
  marketStreams, InsertMarketStream,
  xAccounts, InsertXAccount,
  xFetchLog,
  InsertUser, users,
  conflictEvents, InsertConflictEvent,
  flaggedHeadlines, InsertFlaggedHeadline,
  newsletterSubscriptions, InsertNewsletterSubscription,
  strategosAnalyses, InsertStrategosAnalysis,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot get user: database not available"); return undefined; }
  const result = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim())).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot get user: database not available"); return undefined; }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Channel helpers ───────────────────────────────────────────────────────────

export async function getAllChannels() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(channels).orderBy(channels.position);
}

export async function getChannelById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(channels).where(eq(channels.id, id)).limit(1);
  return result[0];
}

export async function insertChannel(data: InsertChannel) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(channels).values(data);
}

export async function updateChannel(id: number, data: Partial<InsertChannel>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(channels).set(data).where(eq(channels.id, id));
}

export async function deleteChannel(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(channels).where(eq(channels.id, id));
}

// ─── Market Stream helpers ─────────────────────────────────────────────────────

export async function getAllMarketStreams() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(marketStreams).orderBy(marketStreams.position);
}

export async function getMarketStreamById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(marketStreams).where(eq(marketStreams.id, id)).limit(1);
  return result[0];
}

export async function insertMarketStream(data: InsertMarketStream) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(marketStreams).values(data);
}

export async function updateMarketStream(id: number, data: Partial<InsertMarketStream>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(marketStreams).set(data).where(eq(marketStreams.id, id));
}

export async function deleteMarketStream(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(marketStreams).where(eq(marketStreams.id, id));
}

// ─── X Account helpers ─────────────────────────────────────────────────────────

export async function getAllXAccounts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(xAccounts).orderBy(xAccounts.position);
}

export async function getXAccountById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(xAccounts).where(eq(xAccounts.id, id)).limit(1);
  return result[0];
}

export async function insertXAccount(data: InsertXAccount) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(xAccounts).values(data);
}

export async function updateXAccount(id: number, data: Partial<InsertXAccount>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(xAccounts).set(data).where(eq(xAccounts.id, id));
}

export async function deleteXAccount(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(xAccounts).where(eq(xAccounts.id, id));
}

// ─── Tweet cache helpers ───────────────────────────────────────────────────────

/** Returns cached tweets for given usernames ordered by createdAt desc */
export async function getCachedTweets(usernames: string[]) {
  const db = await getDb();
  if (!db) return [];
  if (usernames.length === 0) return [];
  return db
    .select()
    .from(cachedTweets)
    .where(inArray(cachedTweets.username, usernames.map(u => u.toLowerCase())))
    .orderBy(desc(cachedTweets.createdAt))
    .limit(60);
}

/** Upserts tweets into the cache (insert or update on duplicate tweetId) */
export async function upsertCachedTweets(tweets: InsertCachedTweet[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  for (const tweet of tweets) {
    await db.insert(cachedTweets).values(tweet).onDuplicateKeyUpdate({
      set: {
        likeCount: tweet.likeCount,
        retweetCount: tweet.retweetCount,
        replyCount: tweet.replyCount,
        impressionCount: tweet.impressionCount,
        fetchedAt: new Date(),
      },
    });
  }
}

/** Returns the last fetch time for a username, or null if never fetched */
export async function getLastFetchTime(username: string): Promise<Date | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(xFetchLog)
    .where(eq(xFetchLog.username, username.toLowerCase()))
    .limit(1);
  return result[0]?.lastFetchedAt ?? null;
}

/** Updates the last fetch time for a username */
export async function setLastFetchTime(username: string) {
  const db = await getDb();
  if (!db) return;
  await db
    .insert(xFetchLog)
    .values({ username: username.toLowerCase(), lastFetchedAt: new Date() })
    .onDuplicateKeyUpdate({ set: { lastFetchedAt: new Date() } });
}

/** Deletes cached tweets older than 24 hours to keep the table clean */
export async function pruneOldTweets() {
  const db = await getDb();
  if (!db) return;
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db.delete(cachedTweets).where(lt(cachedTweets.fetchedAt, cutoff));
}

// ─── Conflict Event cache helpers ─────────────────────────────────────────────

/** Returns all cached conflict events ordered by date desc */
export async function getCachedConflictEvents() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(conflictEvents).orderBy(desc(conflictEvents.eventDate)).limit(500);
}

/** Upserts conflict events (insert or update on duplicate acledId) */
export async function upsertConflictEvents(events: InsertConflictEvent[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  for (const evt of events) {
    await db.insert(conflictEvents).values(evt).onDuplicateKeyUpdate({
      set: { fatalities: evt.fatalities, notes: evt.notes, fetchedAt: new Date() },
    });
  }
}

/** Returns the timestamp of the most recently fetched event, or null */
export async function getConflictLastFetch(): Promise<Date | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select({ fetchedAt: conflictEvents.fetchedAt })
    .from(conflictEvents).orderBy(desc(conflictEvents.fetchedAt)).limit(1);
  return result[0]?.fetchedAt ?? null;
}

/** Deletes conflict events older than 30 days */
export async function pruneOldConflictEvents() {
  const db = await getDb();
  if (!db) return;
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  await db.delete(conflictEvents).where(lt(conflictEvents.fetchedAt, cutoff));
}

// ─── Flagged Headlines helpers ─────────────────────────────────────────────────

export async function getAllFlaggedHeadlines() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(flaggedHeadlines).orderBy(desc(flaggedHeadlines.flaggedAt));
}

export async function flagHeadline(data: InsertFlaggedHeadline) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(flaggedHeadlines).values(data).onDuplicateKeyUpdate({ set: { flaggedAt: new Date() } });
}

export async function unflagHeadline(url: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(flaggedHeadlines).where(eq(flaggedHeadlines.url, url));
}

export async function isHeadlineFlagged(url: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const result = await db.select({ id: flaggedHeadlines.id }).from(flaggedHeadlines).where(eq(flaggedHeadlines.url, url)).limit(1);
  return result.length > 0;
}

// ─── Tweet flag helpers ────────────────────────────────────────────────────────

export async function setTweetFlagged(tweetId: string, isFlagged: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(cachedTweets).set({ isFlagged }).where(eq(cachedTweets.tweetId, tweetId));
}

// ─── Newsletter Subscription helpers ──────────────────────────────────────────

export async function getNewsletterPrefs(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(newsletterSubscriptions).where(eq(newsletterSubscriptions.userId, userId)).limit(1);
  return result[0] ?? null;
}

export async function upsertNewsletterPrefs(data: InsertNewsletterSubscription) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(newsletterSubscriptions).values(data).onDuplicateKeyUpdate({
    set: { topics: data.topics, frequency: data.frequency, isActive: data.isActive ?? true },
  });
}

export async function getAllNewsletterSubscribers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(newsletterSubscriptions).orderBy(desc(newsletterSubscriptions.createdAt));
}

// ─── User admin helpers ────────────────────────────────────────────────────────

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(asc(users.createdAt));
}

export async function updateUserRole(userId: number, role: "user" | "admin") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

// ─── STRATEGOS Analyses helpers ────────────────────────────────────────────────

export async function getActiveStrategosAnalysis() {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(strategosAnalyses)
    .where(eq(strategosAnalyses.isActive, true))
    .orderBy(desc(strategosAnalyses.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

/** Returns all currently active analyses (multiple can be active simultaneously) */
export async function getAllActiveStrategosAnalyses() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(strategosAnalyses)
    .where(eq(strategosAnalyses.isActive, true))
    .orderBy(desc(strategosAnalyses.createdAt));
}

export async function getStrategosAnalysisById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(strategosAnalyses)
    .where(eq(strategosAnalyses.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getAllStrategosAnalyses() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(strategosAnalyses).orderBy(desc(strategosAnalyses.createdAt));
}

export async function insertStrategosAnalysis(data: InsertStrategosAnalysis) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(strategosAnalyses).values(data);
}

export async function setStrategosAnalysisActive(id: number, isActive: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(strategosAnalyses).set({ isActive }).where(eq(strategosAnalyses.id, id));
}

/** Close an analysis and record calibration data */
export async function closeStrategosAnalysis(
  id: number,
  data: { predictedProbability: number; actualOutcome: string; calibrationScore: number }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(strategosAnalyses)
    .set({
      isActive: false,
      isClosed: true,
      closedAt: new Date(),
      predictedProbability: data.predictedProbability,
      actualOutcome: data.actualOutcome,
      calibrationScore: data.calibrationScore,
    })
    .where(eq(strategosAnalyses.id, id));
}
