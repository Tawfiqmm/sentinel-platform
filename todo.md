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
