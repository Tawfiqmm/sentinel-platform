import { boolean, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const channels = mysqlTable("channels", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  youtubeUrl: varchar("youtubeUrl", { length: 500 }).notNull(),
  videoId: varchar("videoId", { length: 64 }).notNull(),
  position: int("position").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Channel = typeof channels.$inferSelect;
export type InsertChannel = typeof channels.$inferInsert;

export const marketStreams = mysqlTable("market_streams", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", ["tradingview", "youtube"]).notNull().default("tradingview"),
  /** For tradingview: symbol like "NASDAQ:AAPL". For youtube: video ID */
  symbol: varchar("symbol", { length: 255 }).notNull(),
  position: int("position").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MarketStream = typeof marketStreams.$inferSelect;
export type InsertMarketStream = typeof marketStreams.$inferInsert;

export const xAccounts = mysqlTable("x_accounts", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 100 }).notNull(),
  displayName: varchar("displayName", { length: 255 }),
  position: int("position").notNull().default(1),
  stance: mysqlEnum("stance", ["neutral", "institutional", "pro-narrative", "official"]).notNull().default("neutral"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type XAccount = typeof xAccounts.$inferSelect;
export type InsertXAccount = typeof xAccounts.$inferInsert;

// Cached tweets from X API v2 — refreshed every 5 minutes per account
export const cachedTweets = mysqlTable("cached_tweets", {
  id: int("id").autoincrement().primaryKey(),
  tweetId: varchar("tweetId", { length: 64 }).notNull().unique(),
  username: varchar("username", { length: 100 }).notNull(),
  displayName: varchar("displayName", { length: 255 }),
  profileImageUrl: varchar("profileImageUrl", { length: 500 }),
  text: text("text").notNull(),
  createdAt: timestamp("createdAt").notNull(),
  likeCount: int("likeCount").notNull().default(0),
  retweetCount: int("retweetCount").notNull().default(0),
  replyCount: int("replyCount").notNull().default(0),
  impressionCount: int("impressionCount").notNull().default(0),
  mediaUrl: varchar("mediaUrl", { length: 500 }),
  tweetUrl: varchar("tweetUrl", { length: 500 }).notNull(),
  fetchedAt: timestamp("fetchedAt").defaultNow().notNull(),
  isFlagged: boolean("isFlagged").notNull().default(false),
  sourceTier: mysqlEnum("sourceTier", ["tier1", "tier2", "tier3", "unknown"]).notNull().default("unknown"),
});

export type CachedTweet = typeof cachedTweets.$inferSelect;
export type InsertCachedTweet = typeof cachedTweets.$inferInsert;

// Tracks last fetch time per X account for cache invalidation
export const xFetchLog = mysqlTable("x_fetch_log", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  lastFetchedAt: timestamp("lastFetchedAt").defaultNow().notNull(),
});

export type XFetchLog = typeof xFetchLog.$inferSelect;

// Cached conflict events from ACLED API — refreshed every 30 minutes
export const conflictEvents = mysqlTable("conflict_events", {
  id: int("id").autoincrement().primaryKey(),
  acledId: varchar("acledId", { length: 64 }).notNull().unique(),
  eventDate: varchar("eventDate", { length: 20 }).notNull(),
  eventType: varchar("eventType", { length: 100 }).notNull(),
  subEventType: varchar("subEventType", { length: 100 }),
  actor1: varchar("actor1", { length: 255 }),
  country: varchar("country", { length: 100 }).notNull(),
  location: varchar("location", { length: 255 }).notNull(),
  lat: text("lat").notNull(),
  lng: text("lng").notNull(),
  notes: text("notes"),
  fatalities: int("fatalities").notNull().default(0),
  fetchedAt: timestamp("fetchedAt").defaultNow().notNull(),
});

export type ConflictEvent = typeof conflictEvents.$inferSelect;
export type InsertConflictEvent = typeof conflictEvents.$inferInsert;

// Flagged news headlines — manually bookmarked by analysts
export const flaggedHeadlines = mysqlTable("flagged_headlines", {
  id: int("id").autoincrement().primaryKey(),
  url: varchar("url", { length: 1000 }).notNull().unique(),
  title: text("title").notNull(),
  source: varchar("source", { length: 255 }),
  topic: varchar("topic", { length: 64 }),
  flaggedAt: timestamp("flaggedAt").defaultNow().notNull(),
  flaggedBy: varchar("flaggedBy", { length: 64 }),
  analysisTag: varchar("analysisTag", { length: 100 }),
});

export type FlaggedHeadline = typeof flaggedHeadlines.$inferSelect;
export type InsertFlaggedHeadline = typeof flaggedHeadlines.$inferInsert;

// Newsletter subscription preferences per user
export const newsletterSubscriptions = mysqlTable("newsletter_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  topics: json("topics").$type<string[]>().notNull().default([]),
  frequency: mysqlEnum("frequency", ["daily", "twice_weekly", "weekly", "off"]).notNull().default("off"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NewsletterSubscription = typeof newsletterSubscriptions.$inferSelect;
export type InsertNewsletterSubscription = typeof newsletterSubscriptions.$inferInsert;

// STRATEGOS intelligence analyses — multiple can be active simultaneously
export const strategosAnalyses = mysqlTable("strategos_analyses", {
  id: int("id").autoincrement().primaryKey(),
  topic: varchar("topic", { length: 255 }).notNull(),
  confidence: mysqlEnum("confidence", ["HIGH", "MEDIUM", "LOW"]).notNull().default("MEDIUM"),
  effectiveWindowDays: int("effectiveWindowDays").notNull().default(14),
  isActive: boolean("isActive").notNull().default(false),
  jsonPayload: json("jsonPayload").$type<Record<string, unknown>>().notNull(),
  markdownFull: text("markdownFull"),
  // Calibration tracking — filled when analysis is closed
  isClosed: boolean("isClosed").notNull().default(false),
  closedAt: timestamp("closedAt"),
  predictedProbability: int("predictedProbability"),
  actualOutcome: varchar("actualOutcome", { length: 500 }),
  calibrationScore: int("calibrationScore"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StrategosAnalysis = typeof strategosAnalyses.$inferSelect;
export type InsertStrategosAnalysis = typeof strategosAnalyses.$inferInsert;

// App settings — key-value store for admin-configurable settings
export const appSettings = mysqlTable("app_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: text("value"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AppSetting = typeof appSettings.$inferSelect;
