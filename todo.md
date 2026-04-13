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

## Sentinel v3 Visual Polish (pasted_content_2.txt)

### Systemic changes
- [ ] Base body text 12px throughout (paragraphs, descriptions, narrative text)
- [ ] Uniform 12px padding in every panel/column container, 10px 12px for cards
- [ ] Consistent hover: #0d1219 background on card hover, icon #3d5269→#7a95b0, cursor pointer

### Status Bar
- [ ] Instrument name 9px JetBrains Mono uppercase #3d5269
- [ ] Price 11px JetBrains Mono 500 weight #f0f4f8
- [ ] Change % 10px JetBrains Mono 400 weight green/red
- [ ] Divider 1px solid #1e2d40 with 12px padding each side
- [ ] UTC clock HH:MM 11px #c8d6e5, seconds :SS 9px #3d5269
- [ ] Conflict count: number 11px #f0f4f8 · "CONFLICT EVENTS" 9px uppercase #3d5269 · "· ACLED" 8px #3d5269

### Navigation Bar
- [ ] Active tab underline 2px #4a9eff width of text only (not full button)
- [ ] Active tab 12px Syne 500 #4a9eff, inactive 12px Syne 400 #7a95b0, hover #c8d6e5
- [ ] Tab icons 14px · 5px gap before text · vertically centred
- [ ] STRATEGOS badge: green pulse 2s · 9px JetBrains Mono · 3px 10px padding · rgba(74,158,255,0.08) bg · 1px rgba(74,158,255,0.2) border
- [ ] User avatar 28px · #1a3a5c bg · 11px Syne 500 white initial

### Headlines Tab
- [ ] Filter tabs 10px Syne 400 · 10px horizontal padding · 10px gap · active 2px blue underline #4a9eff · inactive #7a95b0
- [ ] Flagged tab count badge 8px JetBrains Mono white on #ff5555 · border-radius 8px · 1px 5px padding · superscript
- [ ] Credibility dot 6px circle · 6px margin-right · green=Tier1 · amber=Tier2 · red=Tier3
- [ ] Headline card min-height 52px · padding 10px 12px · border-bottom 0.5px #1e2d40 · hover #0d1219
- [ ] Source+timestamp one line: source 10px Inter 500 #7a95b0 · middot #3d5269 · timestamp 9px JetBrains Mono #3d5269
- [ ] Headline text 12px Inter 400 #c8d6e5 · hover #f0f4f8 · line-height 1.4 · max 2 lines ellipsis
- [ ] Analysis pill 9px JetBrains Mono · 2px 8px padding · border-radius 3px · rgba(74,158,255,0.15) bg · 1px rgba(74,158,255,0.3) border · #4a9eff text
- [ ] External link + flag icons 12px · 8px gap · #3d5269 rest · #7a95b0 on card hover

### Live Video Tab
- [ ] Analysis banner: rgba(74,158,255,0.08) bg · border-bottom 1px rgba(74,158,255,0.15) · dot #4a9eff · text 9px JetBrains Mono #c8d6e5 · "View →" #4a9eff
- [ ] LIVE badge: 8px JetBrains Mono · #ff5555 text · rgba(255,85,85,0.15) bg · 1px rgba(255,85,85,0.3) border · 2px 6px padding · border-radius 2px · 5px pulsing red dot 1.4s
- [ ] Channel name 10px Inter 400 #7a95b0
- [ ] Control icons 14px · 8px gap · #3d5269 rest · #7a95b0 hover
- [ ] Offline card: same dimensions as live card · #0d1219 bg · channel name 11px Inter #7a95b0 · "Stream offline" 10px Inter #3d5269 · "Check channel →" 9px #4a9eff underlined
- [ ] Broadcast Mode button: 10px Inter #7a95b0 · transparent bg · 1px #1e2d40 border · border-radius 4px · 5px 12px padding. Active: rgba(74,158,255,0.12) bg · 1px rgba(74,158,255,0.4) border · #4a9eff text

### Social Signals Tab
- [ ] All/High Signal toggle: 10px Syne · 28px height · 0 12px padding · border-radius 4px. Inactive: transparent · 1px #1e2d40 · #7a95b0. Active: rgba(74,158,255,0.12) bg · 1px rgba(74,158,255,0.4) border · #4a9eff
- [ ] Stance badge: 9px JetBrains Mono 500 uppercase · 2px 7px padding · border-radius 3px. Neutral: #888780/rgba(136,135,128,0.12)/rgba(136,135,128,0.25). Institutional: blue. Pro-Narrative: amber. Official: green
- [ ] Account header: name 11px Inter 500 #f0f4f8 · handle 9px JetBrains Mono #3d5269 · stance badge · icons right. 6px gaps
- [ ] Tweet card min 72px · 10px 12px padding · border-bottom 0.5px #1e2d40 · hover #0d1219. Text 11px Inter 400 #c8d6e5 line-height 1.5 max 3 lines
- [ ] Engagement row: heart/retweet/comment 9px JetBrains Mono #3d5269 · reach 9px JetBrains Mono #7a95b0
- [ ] Flagged dot 5px circle #4a9eff · absolute 6px top 6px right
- [ ] Column divider 1px solid #1e2d40 full height

### Analytics Situation Bar
- [ ] Title 13px Syne 500 #f0f4f8
- [ ] Confidence badge: HIGH=#34d399/rgba(52,211,153,0.12)/rgba(52,211,153,0.25). MEDIUM=amber. LOW=red. 9px JetBrains Mono 500 · 3px 8px · border-radius 3px
- [ ] Methodology note 9px JetBrains Mono 400 #3d5269 letter-spacing 0.3px
- [ ] Effective window pill: amber if <14d · red if <7d · triangle icon · 9px JetBrains Mono 500. No pill if ≥14d
- [ ] Updated timestamp 9px JetBrains Mono #3d5269 far right
- [ ] Bar height 44px · border-bottom 1px #1e2d40

### Analytics Sub-View Toggle
- [ ] Strip height 36px · border-bottom 1px #1e2d40 · 0 12px padding
- [ ] Active 12px Syne 500 #4a9eff · 2px blue underline · no fill
- [ ] Inactive 12px Syne 400 #7a95b0 · no underline
- [ ] Hover #c8d6e5 · 20px gap between buttons

### Analytics Left Column
- [ ] Section label 9px Syne 500 uppercase letter-spacing 0.5px #3d5269 margin-bottom 10px
- [ ] Probability number 28px JetBrains Mono 500 scenario colour
- [ ] Scenario name 12px Syne 500 scenario colour 80% opacity
- [ ] Range 9px JetBrains Mono 400 #3d5269
- [ ] Colour bar 5px height border-radius 2px margin 6px 0
- [ ] Narrative text 10px Inter 400 #7a95b0 line-height 1.4 max 3 lines
- [ ] Market implication box: #07090d bg · border-left 2px scenario colour · border-radius 3px · 8px 10px padding. 3-row table: asset 10px Inter #7a95b0 left · arrow 14px scenario colour centre · target 11px JetBrains Mono #c8d6e5 right. Row gap 4px
- [ ] Actor credibility row: name 10px Inter #c8d6e5 82px · track 5px with tick marks at 25/50/75% · fill bar colour · % 10px JetBrains Mono 500 bar colour 32px right. Row height 22px gap 6px
- [ ] Assumption badge LEFT of text · 58px fixed width. FRAGILE=#ff5555/rgba(255,85,85,0.12)/rgba(255,85,85,0.25). MEDIUM=amber. SOLID=green. Text 10px Inter #c8d6e5
- [ ] Warning box: rgba(255,85,85,0.08) bg · border-left 3px #ff5555 · 10px Inter 500 #ff5555 · 8px 10px padding
- [ ] Branch cards side by side 8px gap. #0d1219 bg · 1px #1e2d40 border · border-radius 5px · 10px 12px padding. Label 9px JetBrains Mono uppercase #3d5269. Title 11px Syne 500 #ff5555. Probs: A=#34d399 B=#4a9eff C=#ff5555 10px JetBrains Mono 500 12px gap

### Analytics Centre Column
- [ ] Metric cards: #131a24 bg · border-radius 6px · 10px 12px padding · 8px gap. Label 9px Syne uppercase #3d5269. Value 18px JetBrains Mono 500 semantic colour. Sub-label 9px Inter #3d5269
- [ ] Signal volume: 16 bars 48px container · 2px gaps · first 12 #4a9eff 70% · last 4 #ff5555 80% · min bar 2px · 5 time labels 8px JetBrains Mono #3d5269. Caption 9px Inter #3d5269
- [ ] Signal row: dot 5px · text 10px Inter #c8d6e5 line-height 1.4 · meta: tag+source 9px JetBrains Mono #3d5269 · weight micro-pill. Row gap 8px · 0.5px divider
- [ ] Source bias bar 8px height border-radius 4px. Labels 9px JetBrains Mono matching colours. Warning state: border-left 2px #ffb340 · rgba(255,179,64,0.06) bg · warning text 10px Inter 500 #ffb340

### Analytics Right Column
- [ ] Trip-wire card 10px 12px padding · 8px gap. 3 zones with 0.5px dividers. Zone1: severity 9px JetBrains Mono uppercase severity colour · title 10px Inter 500 severity colour. Zone2: CONDITION label 9px #3d5269 · text 10px Inter #7a95b0. IF TRIGGERED label 9px severity colour 70% · text 10px Inter #c8d6e5. ACTION label 9px #3d5269 · text 10px Inter 500 #c8d6e5
- [ ] Market movements label "IF SCENARIO B (41%)" 9px JetBrains Mono uppercase #4a9eff · margin-top 14px. Rows: asset 10px Inter #7a95b0 · arrow 12px scenario colour · target 11px JetBrains Mono #c8d6e5. Row gap 5px · 0.5px divider
- [ ] Analyst actions: number 10px JetBrains Mono #3d5269 18px fixed · text 10px Inter #c8d6e5 line-height 1.4. Gap 8px · 0.5px divider

### Analytics Markets
- [ ] Remove Markets widget from Analytics tab only (conditional render on active tab)

### Conflict Map
- [ ] CONFLICT MAP header: 10px Syne 500 uppercase letter-spacing 0.5px #7a95b0 · map icon 12px · 6px gap
- [ ] Event legend: 9px Inter #c8d6e5 · 7px dot · 8px gap between items · 8px padding · rgba(7,9,13,0.75) bg
- [ ] Map collapse chevron 20px×20px · #3d5269 rest · #7a95b0 hover

### Markets Section
- [ ] Instrument selector: 3 lines per button — name 10px Syne 400 top · price 10px JetBrains Mono 500 middle · change 9px semantic colour bottom. Active: 2px blue underline text-primary. Inactive: text-muted. Hover: text-secondary
- [ ] Timeframe buttons 10px JetBrains Mono · #3d5269 rest · #f0f4f8 active · 2px blue underline active
- [ ] MARKETS header: same as CONFLICT MAP header

## Priority Visual Hierarchy Fixes (pasted_content_3)

- [ ] Probability number: 28px JetBrains Mono 500 in scenario colour (currently ~16-18px)
- [ ] Market implication box: 3-row flex column (Asset | Arrow | Target), background #07090d, border-left 2px scenario colour
- [ ] Scenario block spacing: margin-bottom 16px, padding-bottom 16px, border-bottom 0.5px #1e2d40
- [ ] FRAGILE/MEDIUM/SOLID badge: move to LEFT of assumption text, fixed 58px width, text flex-grow 1
- [ ] Base body font-size: confirm 12px applied everywhere (signal list, scenario narrative, tweet cards)
- [ ] Signal weight label (MEDIUM/HIGH/LOW): render as micro-pill in semantic colour, not plain text
- [ ] Trip-wire card internal zones: add 0.5px dividers between Condition / If Triggered / Action; ACTION label bolder
- [ ] Actor credibility track: add 0.5px hairline tick marks at 25/50/75% positions
- [ ] Source bias warning state: amber left border + amber background tint when pro-narrative >= 60%

## Three High-Value Platform Features (Apr 2026)

- [x] Add Russia-Ukraine analysis to DB (seed with full payload: scenarios, tripwires, signals)
- [x] Add China-Taiwan analysis to DB (seed with full payload: scenarios, tripwires, signals)
- [x] Platform now shows 3 corridors active simultaneously (US-Iran, Russia-Ukraine, China-Taiwan)
- [x] Add corridor selector tab strip to IntelligencePanel (switches between all active analyses)
- [x] STRATEGOS badge in header now shows dynamic count: "3 corridors active"
- [x] Chat resets when switching corridors
- [x] Wire Intel Chat to live STRATEGOS AI pipeline (trpc.intelligence.chat mutation with analysis context)
- [x] Chat sends analysis ID + conversation history to LLM; real AI responses replace placeholder
- [x] Add calibration tracking fields to schema: predictedProbability, actualOutcome, calibrationScore, closedAt
- [x] Generate and apply migration SQL for calibration fields
- [x] Add db helpers: getAllActiveStrategosAnalyses, getStrategosAnalysisById, closeStrategosAnalysis
- [x] Add tRPC procedures: intelligence.listActive, intelligence.getById, intelligence.close
- [x] Add calibration close dialog in IntelligencePanel (admin-only, records outcome + score)
- [x] 6 new vitest tests for intelligence procedures (66 total, all passing)

## Social Feed Grid Fix (Apr 2026)

- [x] Replace flex/grid on social feed container with `display:grid; grid-template-columns: repeat(3, minmax(0, 1fr))`
- [x] Add `overflow:hidden; white-space:nowrap; text-overflow:ellipsis; min-width:0` to feed column headers
- [x] Add `flex-shrink:0; font-size:8px; max-width:70px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap` to stance badges

## Social Feed Scroll Fix (Apr 2026)

- [x] Remove height:100% from .feed-container (was locking it to parent, preventing scroll)
- [x] Make .feed-column use flex-col + overflow-y-auto so each column scrolls independently
- [x] Ensure the outer scroll wrapper in SocialSignalsPanel allows the feed to grow

## Analytics Tab Fixes (Apr 2026)

- [x] Probability number: set to 28px JetBrains Mono, dominant weight over scenario name
- [x] Market implication: restructure as asset rows (ticker | direction | note) not a sentence
- [x] Tripwire severity: fix "ACTIVE" label to use CRITICAL/WATCH/POSITIVE from data, never "ACTIVE"
- [x] Fill bottom-right empty space on Analytics tab with market_movements and analyst_actions from active analysis payload

## Analytics Tab Round 2 Fixes (Apr 2026)

- [x] Force 28px probability with .scenario-probability CSS class using !important
- [x] Rename bottom-right section label to "ANALYST ACTIONS" only (remove "SCENARIO PLAYBOOK")
- [x] Fix market implication rows to 3-column format: asset name left | arrow centre | outcome right
- [x] Close button is already admin-only (user?.role === "admin" guard confirmed in code)
- [x] IF SCENARIO B / IF SCENARIO C market movements tables already in bottom-right panel

## Analytics Tab Round 3 Fixes (Apr 2026)

- [x] Broader CSS selector + inline style to force 28px on probability numbers (both class and style attribute)
- [x] Remove analyst actions from Intelligence Panel right column (keep only in bottom-right panel)
- [x] Close button confirmed admin-only via user?.role === "admin" guard; visible only to admin users
- [x] Fix all Scenario A/B/C market_implication in DB: proper asset names with · separator format

## Analytics Tab Round 4 Fixes (Apr 2026)

- [x] Market implication rows: 2-column layout (asset left, outcome right, colour-coded)
- [x] Probability 28px: pure inline style with display:block, flexShrink:0, minHeight:32px on parent flex row
- [x] Close button: confirmed admin-only (user?.role === 'admin'); both DB accounts are admin so it shows for owner
- [x] Status bar: global refetch button already present; per-instrument retry not applicable (all-or-nothing API)

## Analytics Tab Round 5 Fixes (Apr 2026)

- [x] Convert market_implication from string to structured array [{asset, direction, target}] in DB for all 3 analyses (9 scenarios total)
- [x] Update component renderer to handle array format: one row per object, no splitting/parsing
- [x] Force 28px probability: class + inline style both applied (dual override)
- [x] Hide Close button entirely (removed from situation bar, comment left for future admin panel)
- [x] Fix scenario name truncation: allow 2-line wrap (wordBreak: break-word, whiteSpace: normal)

## Analytics Tab Round 6 Fixes (Apr 2026)
- [x] Probability 28px: changed from span to div with pure inline style (no class), minWidth:52px, textAlign:right
- [x] Close button: removed from code at line 870 (comment only); user seeing stale cache — hard reload required
- [x] Status bar: per-instrument retry button (RefreshCw 9px) appears next to each null price, triggers full refetch
