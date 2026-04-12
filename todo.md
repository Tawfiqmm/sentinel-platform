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

## Sentinel Brief Implementation (Apr 2026)

### Phase 1 — Design System
- [ ] Load JetBrains Mono + Syne fonts via Google Fonts CDN in index.html
- [ ] Apply exact colour tokens in index.css: bg #07090d, surface1 #0c1117, surface2 #131a24, surface3 #1a2333, border #1e2d40, border2 #253347
- [ ] Apply semantic accent colours: blue #4a9eff, red #ff5555, amber #ffb340, green #34d399
- [ ] Apply text colour tokens: primary #f0f4f8, secondary #c8d6e5, muted #7a95b0, faint #3d5269
- [ ] Apply typography scale: JetBrains Mono for data/timestamps/badges, Syne for panel titles, Inter for body

### Phase 2 — Database
- [ ] Create strategos_analyses table (id, topic, created_at, confidence, effective_window_days, is_active, json_payload, markdown_full)
- [ ] Add topic_subscriptions JSON and newsletter_frequency ENUM to users table
- [ ] Fix x_accounts stance enum: neutral|institutional|pro-narrative|official (was bullish|bearish|neutral|unknown)
- [ ] Add analysis_banner_text to app_settings or channels config table
- [ ] Add analysis_tag to flagged_headlines table

### Phase 3 — Backend
- [ ] strategos.getActive query — returns active analysis with json_payload
- [ ] strategos.list admin query — all analyses
- [ ] strategos.add admin mutation — insert new analysis
- [ ] strategos.toggleActive admin mutation — set one analysis as active
- [ ] Fix newsletter frequency enum: daily|twice_weekly|weekly|off
- [ ] Fix newsletter topics to 8: middle_east|iran_gulf|russia_ukraine|china_taiwan|energy_hormuz|gcc_markets|global_macro|emerging_markets
- [ ] Add settings.getBannerText / settings.setBannerText procedures

### Phase 4 — Analytics Intelligence Panel
- [ ] Situation Bar: topic + confidence badge + methodology note + effective window warning + last updated
- [ ] Sub-view toggle: Intelligence Panel / Intel Chat with blue underline active state
- [ ] Left column: 3 scenario blocks (A=green B=blue C=red) with probability bar + market implication box
- [ ] Left column: Actor credibility rows with coloured bars
- [ ] Left column: Assumptions health rows with FRAGILE/MEDIUM/SOLID badges + warning box
- [ ] Left column: Alternate branches 2-card layout
- [ ] Centre column: 4 metric cards in 2x2 grid
- [ ] Centre column: Signal volume bar chart (16 bars, SVG, spike detection)
- [ ] Centre column: Signal intelligence list (max 6 rows, dot + text + meta)
- [ ] Centre column: Source bias horizontal bar (3 segments: pro/neutral/anti)
- [ ] Right column: Trip-wire cards (CRITICAL/WATCH/POSITIVE with left border colours)
- [ ] Right column: Market movements table (Scenario B and C)
- [ ] Right column: Analyst action items (4 numbered items)

### Phase 5 — Intel Chat
- [ ] Context strip (28px, mono text, analysis topic)
- [ ] Message bubbles: analyst right-aligned, STRATEGOS left-aligned card
- [ ] STRATEGOS response card format: situation + probability table + trip-wire + market implication
- [ ] Question chips (3 static chips from active trip-wire titles)
- [ ] Input field (44px, send on Enter, placeholder response card)

### Phase 6 — Admin Panel
- [ ] New "Analyses" tab: list all strategos_analyses, toggle is_active, add new analysis form
- [ ] Fix X Accounts stance options: neutral|institutional|pro-narrative|official
- [ ] Add analysis_banner_text field to Live Video settings in admin
- [ ] Newsletter tab: subscriber list + Send Preview + Send Now buttons

### Phase 7 — Tab Visual Updates
- [ ] Headlines: credibility dot per spec (6px, tier1=green tier2=amber tier3=red)
- [ ] Headlines: analysis pill on flagged headlines (blue pill, analysis_tag, clickable)
- [ ] Live Video: analysis banner strip (28px, blue tint, hidden when empty)
- [ ] Live Video: offline card (channel name + "Stream offline" + "Check channel" link)
- [ ] Social: stance labels per new taxonomy (neutral=grey institutional=blue pro-narrative=amber official=green)
- [ ] Social: High Signal filter toggle (All / High Signal buttons)
- [ ] Social: flagged tweet blue dot (5px, top-right corner)

### Phase 8 — Preferences Page
- [ ] 8 topic toggle cards in 2-column grid
- [ ] 4 frequency radio options (Daily 7am UTC / Twice weekly / Weekly / Off)
- [ ] Save preferences button (full width, blue)
- [ ] Unsubscribe from all text link
- [ ] Page uses same status bar + nav bar as dashboard

### Tests
- [ ] Vitest for strategos.getActive / strategos.add / strategos.toggleActive
- [ ] Vitest for newsletter with correct 8 topics and 4 frequencies

## Analytics Tab Full Rebuild (Against Developer Brief)

- [ ] Backend: intelligence.getAnalysis reads from strategos_analyses DB table (not static constant)
- [ ] Situation Bar: topic + confidence badge (HIGH=green MEDIUM=amber LOW=red) + methodology note (mono) + effective window warning (red<7d amber<14d) + updated_at timestamp
- [ ] Sub-view toggle: Intelligence Panel / Intel Chat with blue underline active state
- [ ] LEFT COL: 3 scenario blocks — letter+name left, probability% right, colour A=green B=blue C=red
- [ ] LEFT COL: probability range (low-high) shown alongside point estimate
- [ ] LEFT COL: thin horizontal bar at probability% width in scenario colour
- [ ] LEFT COL: market implication box INSIDE each scenario block (left-bordered, border=scenario colour)
- [ ] LEFT COL: divider then "WHO IS CREDIBLE?" section — actor rows with name, bar (width=credibility%), percentage
- [ ] LEFT COL: "ARE ASSUMPTIONS HOLDING?" section — 4 rows with assumption text + FRAGILE/MEDIUM/SOLID badge
- [ ] LEFT COL: FRAGILE warning box (red bg) if any assumption is FRAGILE
- [ ] LEFT COL: Alternate branches — 2 cards side by side, branch label+title, A/B/C probabilities in colours
- [ ] CENTRE COL: 4 metric cards in 2x2 grid (base prob blue, window days amber, source bias% amber, FRAGILE count red)
- [ ] CENTRE COL: Signal volume SVG bar chart — 16 bars, first 12 blue, last 4 red if spike detected, y-axis from zero
- [ ] CENTRE COL: Signal list max 6 rows — dot + text + meta (tag source weight_label) in 9px mono
- [ ] CENTRE COL: Source bias horizontal bar — 3 segments (pro_narrative red, neutral green, anti_narrative blue) with % labels
- [ ] CENTRE COL: Source bias warning text if pro_narrative or anti_narrative > 60%
- [ ] RIGHT COL: Trip-wire cards — severity label + title (in severity colour) + condition + probability_update + analyst_action
- [ ] RIGHT COL: Market movements — IF SCENARIO B and IF SCENARIO C tables with asset/direction arrow/target
- [ ] RIGHT COL: Analyst actions — 4 numbered items in mono
- [ ] INTEL CHAT: context strip (28px dark, mono text)
- [ ] INTEL CHAT: message bubbles (analyst right-aligned, STRATEGOS left-aligned card)
- [ ] INTEL CHAT: STRATEGOS response card format (situation + prob table + trip-wire + market implication)
- [ ] INTEL CHAT: 3 static question chips from trip-wire titles
- [ ] INTEL CHAT: 44px input field, send on Enter, placeholder response card (no backend call)
