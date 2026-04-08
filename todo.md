# YouTube Live Viewer - TODO

## Phase 1 (Completed)
- [x] Add `channels` table to drizzle schema
- [x] Generate and apply migration SQL
- [x] Add channel query helpers in server/db.ts
- [x] Add tRPC channel router with: list (public), add (admin), update (admin), remove (admin), toggleActive (public)
- [x] Seed 4 default news channels
- [x] Elegant dark-themed global styles in index.css
- [x] Home page: 2x2 responsive grid layout with YouTube embed players
- [x] Channel card component with YouTube iframe embed
- [x] Individual volume control slider per channel
- [x] Mute/unmute toggle per channel
- [x] Solo (mute-all-except-one) button per channel
- [x] Fullscreen mode per channel
- [x] Channel info overlay (title + description)
- [x] Toggle channel on/off (user capability)
- [x] Graceful empty state when channel is off
- [x] Admin route /admin protected by role check
- [x] Admin login redirect if not authenticated or not admin
- [x] Channel list management table
- [x] Add channel form (title, description, YouTube URL/video ID)
- [x] Edit channel inline or modal
- [x] Remove channel with confirmation
- [x] Reorder channels (position 1-4)
- [x] Responsive layout for tablet/mobile
- [x] Loading skeletons for channels
- [x] Error handling for invalid YouTube URLs
- [x] Vitest tests for channel router procedures
- [x] Final checkpoint

## Phase 2 — Three-Layer Dashboard Redesign

### Database & Backend
- [x] Add `market_streams` table (id, title, type: 'tradingview'|'youtube', symbol/videoId, position, isActive)
- [x] Add `x_accounts` table (id, username, displayName, position, isActive)
- [x] Generate and apply migrations
- [x] Seed TradingView charts: S&P 500, Gold, Oil, BTC, EUR/USD, Nasdaq
- [x] Seed financial YouTube streams: Bloomberg, CNBC
- [x] Seed default X accounts: Reuters, BBCBreaking, Bloomberg, WSJ, FT
- [x] Add market_streams tRPC router (list public, CRUD admin)
- [x] Add x_accounts tRPC router (list public, CRUD admin)
- [x] Update channels router to support up to 6 channels

### Layer 1 — News Channels (horizontal row of 6)
- [x] Horizontal scrollable row of 6 news channel cards
- [x] Compact card design (smaller controls) to fit 6 across
- [x] Update seed data to 6 news channels
- [x] Retain all controls: volume, mute, solo, fullscreen, on/off, info

### Layer 2 — Markets
- [x] TradingView widget grid (S&P 500, Gold, Oil, BTC, EUR/USD, Nasdaq)
- [x] Financial YouTube streams row (Bloomberg, CNBC)
- [x] Toggle between chart and stream view per slot
- [x] Admin can add/edit/remove market items

### Layer 3 — X Tweets
- [x] X embedded timeline widgets using official Twitter embed API
- [x] Admin-configurable list of X usernames
- [x] Horizontal scrollable row of X timeline embeds
- [x] Admin panel section for managing X accounts

### Admin Panel Updates
- [x] Tab navigation: News Channels / Market Streams / X Accounts
- [x] Market streams management (add/edit/remove, type selector)
- [x] X accounts management (add/edit/remove username)

### Polish
- [x] Full-page three-layer layout with section headers and labels
- [x] Responsive behavior across screen sizes
- [x] Vitest tests for new routers
- [x] Final checkpoint

## Bug Fix — X (Twitter) Timelines Empty [SUPERSEDED by X API v2 integration]
- [x] Diagnose Twitter widget API failure in iframe context
- [x] Replace with working embed solution (superseded — X API v2 used instead)
- [x] Ensure each card shows real tweets or a clear direct link fallback
- [x] Test and checkpoint

## Bug Fix — X Tweets via twikit [SUPERSEDED by X API v2 integration]
- [x] Add X_USERNAME, X_PASSWORD, X_EMAIL secrets (superseded)
- [x] Install twikit Python library (superseded — Cloudflare blocked server IP)
- [x] Add tweets table to DB for caching fetched tweets
- [x] Add tRPC endpoint to fetch/refresh tweets per account
- [x] Build TweetCard component with elegant dark styling
- [x] Update Layer 3 to display real tweet cards
- [x] Auto-refresh tweets every 5 minutes
- [x] Test and checkpoint

## X API v2 Integration
- [x] Store X_BEARER_TOKEN, X_API_KEY, X_API_SECRET as secrets
- [x] Add cached_tweets table to DB schema
- [x] Build server-side X API v2 tweet fetcher (fetch by username, cache 5 min)
- [x] Add tRPC tweets router: getTweets (public), refreshTweets (protected)
- [x] Build TweetCard component with profile image, text, metrics, link
- [x] Update Layer 3 (XTimelineCard) to use real tweet data from tRPC
- [x] Auto-refresh every 5 minutes
- [x] Write vitest tests for tweets router
- [x] Checkpoint and deliver

## Market Layout Redesign (Human-Centric)
- [x] Research best layout pattern for 6 TradingView charts + 2 YouTube streams
- [x] Implement new market layout: large primary chart + smaller secondary charts
- [x] Ensure charts are tall enough to read price, trend, and date range clearly
- [x] Restore admin panel CRUD fixes for all three tabs
- [x] Test and checkpoint

## Chart Grid & X Logo Fix
- [x] Change TradingView chart grid from featured+supporting to uniform 2-column grid (all same size)
- [x] Set chart card height to ~340px so each chart is large and readable
- [x] Replace Twitter bird icon (lucide Twitter) with correct X logo (SVG) throughout the app
- [x] Checkpoint and deliver

## TradingView Charts Fix (sentinel.ceo CSP issue)
- [x] Replace TradingView iframe embed with official TradingView Advanced Chart widget script
- [x] Ensure charts load on custom domain sentinel.ceo without CSP/X-Frame-Options blocking
- [x] Test all 6 chart symbols load correctly
- [x] Checkpoint and deliver

## X Tweet Fetching Fix
- [x] Diagnose which accounts fail and why (API test for BBCBreaking, OSINTdefender, WSJmarkets)
- [x] Fix user ID lookup and tweet fetch logic for all accounts
- [x] Add per-account error handling so one failure doesn't block others
- [x] Cache user IDs in DB to avoid repeated lookups hitting rate limits
- [x] Checkpoint and deliver

## X Tweets Deep Fix
- [x] Deep diagnostic: test all accounts via X API and check DB state
- [x] Fix all failing accounts and force-populate cache
- [x] Checkpoint and deliver

## Layout Improvements (Apr 2026)
- [x] Move Conflict Map to full-width hero section between Layer 1 and Layer 2
- [x] Add global status bar at top of page (event count, channel count, market status, last refresh)
- [x] Replace section headers with persistent sticky top navigation tabs
- [x] Unify card visual spec across all card types (same border, padding, header height)
- [x] Add collapsible right sidebar for conflict event detail (replaces floating popup)

## Bug Fix — Infinite Re-render Loop (Apr 2026)
- [x] Fix "Maximum update depth exceeded" caused by IntersectionObserver scroll-spy and unstable useEffect deps in Home.tsx

## Professional Intelligence Redesign (Apr 2026)
- [x] Add live market price strip (Oil, Gold, S&P 500, BTC, EUR/USD) to status bar via Yahoo Finance or similar API
- [x] Add RSS/text news headline feeds via news API (NewsData.io or similar) alongside video channels
- [x] Redesign to two-column fixed-viewport layout (no full-page scroll) — left: news+social, right: map+markets
- [x] Add broadcast mode toggle — expands one selected video channel to fill left column

## Markets Section Professional Redesign (Apr 2026)
- [x] Primary + secondary chart layout: 1 large user-selectable primary chart (380px) + up to 4 secondary charts (200px) in 2x2 grid
- [x] Move YouTube financial streams (Bloomberg, CNBC) out of Markets into Live Video tab
- [x] Enhance price ticker: add absolute change (points/dollars) and market open/closed indicator

## Bug Fix — TradingView contentWindow Error (Apr 2026)
- [x] Fix "contentWindow is not available" error from TradingView widget when chart container is hidden/shown

## Dashboard Refinements Round 2 (Apr 2026)
- [x] Widen left column to 45% in video mode, 40% in text/social mode
- [x] Rename right panel tabs: "Map + Markets" -> "Overview", "Map Expanded" -> "Map Focus"
- [x] Move Broadcast Mode toggle from nav bar into Live Video panel header
- [x] Reduce X feed card height from 420px to 280px for denser signal scanning
- [x] Clean up status bar: remove LIVE badge and last-updated timestamp, keep only market ticker + UTC clock
- [x] Add Oil/Gold sparkline (1-day intraday) to conflict event detail sidebar

## Markets Redesign — Option B (Apr 2026)
- [x] Replace primary/secondary chart layout with single full-height TradingView chart
- [x] Add prominent instrument selector strip with live price, change %, and mini sparkline per instrument
- [x] Selected instrument highlighted; clicking switches the main chart instantly
- [x] Test and checkpoint

## Landing Page & Navigation (Apr 2026)
- [x] Build professional landing page that matches the dashboard theme (dark, intelligence-focused)
- [x] Add email-only login form on landing page (enter email -> access dashboard)
- [x] Wire email login to existing Manus OAuth or add email OTP backend
- [x] Add Analytics tab to top nav bar
- [x] Analytics tab shows "Coming Soon" panel when clicked
- [x] Test and checkpoint

## Routing Fix (Apr 2026)
- [x] Make root URL / show landing page for unauthenticated users (sentinel.ceo opens to landing)
- [x] After email login, redirect to / (RootRoute handles auth gating)
- [x] /dashboard route shows the main intelligence dashboard (authenticated only)

## Sentinel v2 Intelligence Layer (Apr 2026)

### Database / Schema
- [x] Add `isFlagged` boolean, `sourceTier` varchar to `cachedTweets`
- [x] Add `stance` enum column to `xAccounts` (bullish|bearish|neutral|unknown)
- [x] Add `newsletterSubscriptions` table (id, userId, topics JSON, frequency, createdAt)
- [x] Add `flaggedHeadlines` table (url TEXT PK, title, source, flaggedAt, flaggedBy)

### Backend (tRPC)
- [x] `headlines.flag` mutation — insert/remove flagged headline by URL
- [x] `headlines.flagged` query — return all flagged headlines
- [x] `xAccounts.setStance` mutation — update stance on an X account
- [x] `tweets.flag` mutation — toggle isFlagged on a cached tweet
- [x] `newsletter.subscribe` mutation — upsert subscription preferences
- [x] `newsletter.getPrefs` query — return current user's preferences
- [x] `newsletter.listSubscribers` admin query — all subscribers
- [x] `intelligence.getAnalysis` query — placeholder STRATEGOS analysis
- [x] `intelligence.chat` mutation — STRATEGOS LLM chat
- [x] `adminUsers.list` query — list all users for admin panel
- [x] `adminUsers.setRole` mutation — update user role

### Headlines Tab
- [x] Add "Flagged" tab to NEWS_TOPICS strip
- [x] Add credibility dot (color-coded by source tier) to each headline card
- [x] Add flag pill button on each headline card (toggle flagged state)

### Live Video Tab
- [x] Add analysis strip below PanelHeader (last-updated summary line)
- [x] Add offline/error overlay on ChannelCard when iframe fails to load

### Social Signals Tab
- [x] Add "High Signal" filter toggle button in PanelHeader actions
- [x] Add stance label badge next to account name in XTimelineCard header
- [x] Add blue dot indicator on flagged tweets in TweetCard

### Analytics Tab — Intelligence Panel
- [x] Replace "Coming Soon" with full Intelligence Panel layout
- [x] Situation bar: 1-line current assessment with severity badge
- [x] Scenarios section with probability bars and trigger tags
- [x] Key Signals section with credibility dots and relevance badges
- [x] Trip-Wires section with ACTIVE/WATCH/CLEAR status badges
- [x] "Intel Chat" sub-tab toggle in PanelHeader
- [x] Intel Chat view: context strip, message bubbles, quick-chips, text input

### Navigation Bar
- [x] Add "STRATEGOS Active" badge (blue pulse dot + text) to nav bar
- [x] Add user avatar circle (initials) linking to /preferences

### Newsletter Preferences Page
- [x] New page at /preferences route in App.tsx
- [x] Topic toggles: World / Middle East / Ukraine / Business / Intel Briefs
- [x] Frequency radio: Real-time | Daily Digest | Weekly Brief
- [x] Save button + Unsubscribe All button

### Admin Panel
- [x] Add "Newsletter" tab: subscriber count, subscriber table
- [x] Add Users tab with user list and role toggle

### Tests
- [x] All 60 tests passing (6 test files)
