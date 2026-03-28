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

## Bug Fix — X (Twitter) Timelines Empty
- [x] Diagnose Twitter widget API failure in iframe context
- [x] Replace with working embed solution (superseded by X API v2 integration)
- [x] Ensure each card shows real tweets or a clear direct link fallback
- [x] Test and checkpoint

## Bug Fix — X Tweets via twikit
- [x] Add X_USERNAME, X_PASSWORD, X_EMAIL secrets (superseded by X API v2)
- [x] Install twikit Python library and create tweet fetcher script (superseded)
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

## Layout Redesign & Admin Fix
- [x] Redesign Layer 1: ultra-compact news strip (fixed ~180px height), 6 channels side by side
- [x] Redesign Layer 2: 2-row x 3-col chart grid with taller cards (~280px), financial streams below in 2-col
- [x] Redesign Layer 3: X tweet columns with fixed height (~320px)
- [x] Ensure all three layers visible on one screen without scrolling on 1080p
- [x] Fix admin panel: channels tab add/edit/remove working
- [x] Fix admin panel: market streams tab add/edit/remove working
- [x] Fix admin panel: X accounts tab add/edit/remove working
- [x] Fix admin panel: auth guard and role check
- [x] Test all admin CRUD operations end-to-end
- [x] Checkpoint and deliver
