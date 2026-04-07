import { trpc } from "@/lib/trpc";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import ChannelCard from "@/components/ChannelCard";
import MarketCard from "@/components/MarketCard";
import XTimelineCard from "@/components/XTimelineCard";
import ConflictMap, { ConflictEvent, getEventColor } from "@/components/ConflictMap";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import {
  Settings, Tv2, Loader2, VolumeX, TrendingUp,
  Map as MapIcon, ExternalLink, AlertTriangle,
  Radio, Clock, Maximize2, Minimize2, RefreshCw,
  Newspaper, ChevronDown, ChevronUp, ArrowUpRight,
} from "lucide-react";
import XLogo from "@/components/XLogo";
import { cn } from "@/lib/utils";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";

// ─── Card shell — unified spec for all content cards ─────────────────────────
export function CardShell({
  children, className, style,
}: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={cn("rounded-xl overflow-hidden border flex flex-col", className)}
      style={{ borderColor: "oklch(0.22 0.015 260)", background: "oklch(0.09 0.008 260)", ...style }}
    >
      {children}
    </div>
  );
}

// ─── Panel header — unified 34px header for all panels ───────────────────────
function PanelHeader({
  icon, label, badge, actions,
}: { icon: React.ReactNode; label: string; badge?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div
      className="flex items-center gap-2 px-3 shrink-0"
      style={{ height: "34px", background: "oklch(0.11 0.01 260)", borderBottom: "1px solid oklch(0.20 0.015 260)" }}
    >
      <div className="w-3.5 h-3.5 flex items-center justify-center shrink-0 text-muted-foreground">{icon}</div>
      <span className="text-[10px] font-bold uppercase tracking-widest text-foreground truncate flex-1">{label}</span>
      {badge}
      {actions && <div className="flex items-center gap-1 ml-auto shrink-0">{actions}</div>}
    </div>
  );
}

// ─── UTC Clock ───────────────────────────────────────────────────────────────
function UtcClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
      {time.toUTCString().slice(17, 25)} UTC
    </span>
  );
}

// ─── Market Price Ticker ──────────────────────────────────────────────────────
// Market open/closed: NYSE 9:30am-4pm ET (Mon-Fri), NYMEX 6pm-5pm ET (Sun-Fri)
// We use a simple heuristic based on UTC time
function isMarketOpen(symbol: string): boolean {
  const now = new Date();
  const day = now.getUTCDay(); // 0=Sun, 6=Sat
  const hourUTC = now.getUTCHours();
  const minUTC = now.getUTCMinutes();
  const timeUTC = hourUTC * 60 + minUTC;
  if (symbol === "EURUSD=X") {
    // Forex: 24/5, closed Sat + Sun
    return day >= 1 && day <= 5;
  }
  if (symbol === "BTC-USD") return true; // Crypto: 24/7
  // US equities & futures: NYSE 13:30-20:00 UTC (9:30am-4pm ET)
  if (day === 0 || day === 6) return false;
  return timeUTC >= 13 * 60 + 30 && timeUTC < 20 * 60;
}

function MarketPriceTicker() {
  const { data, isLoading, refetch } = trpc.marketPrices.live.useQuery(undefined, {
    refetchInterval: 60 * 1000,
    staleTime: 30 * 1000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
        <Loader2 className="w-2.5 h-2.5 animate-spin" />
        <span>Loading prices...</span>
      </div>
    );
  }

  if (!data || data.length === 0) return null;

  return (
    <div className="flex items-center gap-3 overflow-x-auto">
      {data.map(item => {
        const isUp = (item.changePercent ?? 0) >= 0;
        const dirColor = isUp ? "#34d399" : "#f87171";
        const pct = item.changePercent != null ? `${isUp ? "+" : ""}${item.changePercent.toFixed(2)}%` : null;
        const absChange = item.change != null
          ? `${isUp ? "+" : ""}${item.label === "EUR/USD" ? item.change.toFixed(4) : item.change >= 100 ? item.change.toFixed(0) : item.change.toFixed(2)}`
          : null;
        const price = item.price != null
          ? item.price >= 10000
            ? item.price.toLocaleString("en-US", { maximumFractionDigits: 0 })
            : item.price >= 1000
            ? item.price.toLocaleString("en-US", { maximumFractionDigits: 1 })
            : item.price.toFixed(item.label === "EUR/USD" ? 4 : 2)
          : "—";
        const open = isMarketOpen(item.symbol);
        return (
          <div key={item.symbol} className="flex items-center gap-1 shrink-0">
            {/* Open/closed dot */}
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: open ? "#34d399" : "oklch(0.40 0.01 260)", boxShadow: open ? "0 0 4px #34d399" : "none" }}
              title={open ? "Market open" : "Market closed"}
            />
            <span className="text-[10px] text-muted-foreground font-medium">{item.label}</span>
            <span className="text-[10px] font-bold text-foreground">{price}</span>
            {absChange && pct && (
              <span className="text-[10px] font-medium" style={{ color: dirColor }}>
                {absChange} ({pct})
              </span>
            )}
          </div>
        );
      })}
      <button
        onClick={() => refetch()}
        className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors shrink-0"
        title="Refresh prices"
      >
        <RefreshCw className="w-2.5 h-2.5" />
      </button>
    </div>
  );
}

// ─── News Headline Feed ───────────────────────────────────────────────────────
const NEWS_TOPICS = [
  { id: "world",    label: "World" },
  { id: "mideast",  label: "Middle East" },
  { id: "ukraine",  label: "Ukraine" },
  { id: "business", label: "Business" },
] as const;
type NewsTopic = typeof NEWS_TOPICS[number]["id"];

function NewsHeadlineFeed() {
  const [topic, setTopic] = useState<NewsTopic>("world");
  const { data, isLoading, refetch } = trpc.newsFeed.headlines.useQuery(
    { topic, limit: 30 },
    { refetchInterval: 5 * 60 * 1000, staleTime: 2 * 60 * 1000 }
  );

  const formatTime = (pubDate: string) => {
    try {
      const d = new Date(pubDate);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch { return ""; }
  };

  return (
    <div className="flex flex-col h-full">
      <PanelHeader
        icon={<Newspaper className="w-3.5 h-3.5" />}
        label="Headlines"
        actions={
          <button onClick={() => refetch()} className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors" title="Refresh">
            <RefreshCw className="w-3 h-3" />
          </button>
        }
      />

      {/* Topic tabs */}
      <div className="flex items-center gap-0 shrink-0 overflow-x-auto"
        style={{ borderBottom: "1px solid oklch(0.18 0.012 260)", background: "oklch(0.095 0.009 260)" }}>
        {NEWS_TOPICS.map(t => (
          <button
            key={t.id}
            onClick={() => setTopic(t.id)}
            className={cn(
              "px-3 py-1.5 text-[10px] font-medium transition-colors shrink-0 border-b-2",
              topic === t.id
                ? "text-foreground border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Headlines list */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-24 gap-2 text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="text-xs">Loading headlines...</span>
          </div>
        ) : !data?.items.length ? (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">No headlines available</div>
        ) : (
          <div className="divide-y" style={{ borderColor: "oklch(0.15 0.012 260)" }}>
            {data.items.map((item, i) => (
              <a
                key={i}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 px-3 py-2 hover:bg-white/5 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-medium text-foreground leading-snug group-hover:text-primary transition-colors line-clamp-2">
                    {item.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {item.source && (
                      <span className="text-[10px] text-muted-foreground truncate">{item.source}</span>
                    )}
                    {item.pubDate && (
                      <span className="text-[10px] text-muted-foreground shrink-0">{formatTime(item.pubDate)}</span>
                    )}
                  </div>
                </div>
                <ArrowUpRight className="w-3 h-3 text-muted-foreground group-hover:text-primary shrink-0 mt-0.5 transition-colors" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Event Detail Sidebar ─────────────────────────────────────────────────────
// SVG sparkline for price data
function PriceSparkline({ points, color }: { points: Array<{ t: number; v: number }>; color: string }) {
  if (points.length < 2) return <div className="h-10 flex items-center justify-center text-[10px] text-muted-foreground">No data</div>;
  const W = 280; const H = 48;
  const vals = points.map(p => p.v);
  const min = Math.min(...vals); const max = Math.max(...vals);
  const range = max - min || 1;
  const xs = points.map((_, i) => (i / (points.length - 1)) * W);
  const ys = vals.map(v => H - ((v - min) / range) * (H - 4) - 2);
  const d = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const isUp = vals[vals.length - 1] >= vals[0];
  const lineColor = isUp ? '#22c55e' : '#ef4444';
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: '48px' }}>
      <path d={d} fill="none" stroke={lineColor} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function EventDetailSidebar({ event, open, onClose }: {
  event: ConflictEvent | null; open: boolean; onClose: () => void;
}) {
  const color = event ? getEventColor(event.eventType) : null;
  // Fetch Oil and Gold sparklines when an event is selected
  const sparklineSymbols = useMemo(() => ['CL=F', 'GC=F'], []);
  const { data: sparklineData } = trpc.marketPrices.sparkline.useQuery(
    { symbols: sparklineSymbols },
    { enabled: open && event !== null, staleTime: 5 * 60 * 1000 }
  );
  return (
    <Sheet open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <SheetContent
        side="right"
        className="w-[340px] sm:max-w-[340px] p-0 flex flex-col overflow-hidden"
        style={{ background: "oklch(0.09 0.008 260)", borderLeft: "1px solid oklch(0.22 0.015 260)" }}
      >
        <SheetHeader className="px-4 py-3 shrink-0"
          style={{ borderBottom: "1px solid oklch(0.20 0.015 260)", background: "oklch(0.11 0.01 260)" }}>
          <div className="flex items-center gap-2">
            {color && <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color.fill }} />}
            <SheetTitle className="text-sm font-bold text-foreground">{color?.label ?? "Event Detail"}</SheetTitle>
          </div>
        </SheetHeader>
        {event ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Location</p>
              <p className="text-sm font-semibold text-foreground">{event.location}</p>
              <p className="text-xs text-muted-foreground">{event.country}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Date</p>
              <p className="text-sm text-foreground">{event.date}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Event Type</p>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color?.fill }} />
                <p className="text-sm text-foreground">{event.eventType}</p>
              </div>
              {event.subEventType && <p className="text-xs text-muted-foreground mt-0.5 pl-4">{event.subEventType}</p>}
            </div>
            {event.actor1 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Actor</p>
                <p className="text-sm text-foreground">{event.actor1}</p>
              </div>
            )}
            {event.fatalities > 0 && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg"
                style={{ background: "oklch(0.65 0.18 15 / 0.1)", border: "1px solid oklch(0.65 0.18 15 / 0.25)" }}>
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" style={{ color: "#ff6b6b" }} />
                <div>
                  <p className="text-[10px] uppercase tracking-widest" style={{ color: "#ff6b6b" }}>Fatalities</p>
                  <p className="text-lg font-bold" style={{ color: "#ff6b6b" }}>{event.fatalities}</p>
                </div>
              </div>
            )}
            {event.notes && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Notes</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{event.notes}</p>
              </div>
            )}
            {/* Oil & Gold sparklines */}
            <div className="pt-2 border-t" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Market Reaction (Today)</p>
              {sparklineData ? (
                <div className="space-y-2">
                  {sparklineData.map(s => (
                    <div key={s.symbol}>
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[10px] text-muted-foreground">{s.symbol === 'CL=F' ? 'Oil (WTI)' : 'Gold'}</span>
                        {s.currentPrice != null && (
                          <span className="text-[10px] font-mono text-foreground">${s.currentPrice.toFixed(2)}</span>
                        )}
                      </div>
                      <PriceSparkline points={s.points} color={s.symbol === 'CL=F' ? '#f59e0b' : '#eab308'} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-10 flex items-center justify-center text-[10px] text-muted-foreground">
                  Loading market data...
                </div>
              )}
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Coordinates</p>
              <p className="text-xs font-mono text-muted-foreground">{event.lat.toFixed(4)}, {event.lng.toFixed(4)}</p>
              <a href={`https://www.google.com/maps?q=${event.lat},${event.lng}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] mt-1" style={{ color: "oklch(0.65 0.18 250)" }}>
                <ExternalLink className="w-3 h-3" />Open in Google Maps
              </a>
            </div>
            <div className="pt-2 border-t" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
              <p className="text-[10px] text-muted-foreground">
                Source: <span className="text-foreground">ACLED</span> · ID: <span className="font-mono">{event.id}</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs">No event selected</div>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Channel Selector Strip (for broadcast mode) ──────────────────────────────
function ChannelSelectorStrip({
  channels, activeId, onSelect,
}: { channels: { id: number; title: string; isActive: boolean }[]; activeId: number | null; onSelect: (id: number) => void }) {
  return (
    <div className="flex items-center gap-1 px-2 py-1 overflow-x-auto shrink-0"
      style={{ background: "oklch(0.095 0.009 260)", borderTop: "1px solid oklch(0.18 0.012 260)" }}>
      {channels.filter(c => c.isActive).map(c => (
        <button
          key={c.id}
          onClick={() => onSelect(c.id)}
          className={cn(
            "px-2 py-0.5 rounded text-[10px] font-medium transition-colors shrink-0 truncate max-w-[120px]",
            activeId === c.id
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
          style={{
            background: activeId === c.id ? "oklch(0.65 0.18 250 / 0.2)" : "transparent",
            border: `1px solid ${activeId === c.id ? "oklch(0.65 0.18 250 / 0.4)" : "oklch(0.20 0.015 260)"}`,
          }}
        >
          {c.title}
        </button>
      ))}
    </div>
  );
}

// ─── Main Home component ──────────────────────────────────────────────────────
export default function Home() {
  const { data: channels, isLoading: channelsLoading } = trpc.channels.list.useQuery();
  const { data: marketStreams, isLoading: marketsLoading } = trpc.marketStreams.list.useQuery();
  // Live prices and sparklines for the instrument selector strip
  const { data: livePrices } = trpc.marketPrices.live.useQuery(undefined, { refetchInterval: 60 * 1000, staleTime: 30 * 1000 });
  const allSymbols = useMemo(() => ['CL=F', 'GC=F', '^GSPC', 'BTC-USD', 'EURUSD=X'], []);
  const { data: stripSparklines } = trpc.marketPrices.sparkline.useQuery({ symbols: allSymbols }, { staleTime: 5 * 60 * 1000, refetchInterval: 5 * 60 * 1000 });
  const { data: xAccounts, isLoading: xLoading } = trpc.xAccounts.list.useQuery();
  const { data: tweets, isLoading: tweetsLoading } = trpc.tweets.list.useQuery(
    undefined, { refetchInterval: 5 * 60 * 1000 }
  );
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  // Redirect unauthenticated users to landing page
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/landing");
    }
  }, [isAuthenticated, authLoading, setLocation]);

  // ── State ──────────────────────────────────────────────────────────────────
  const [broadcastMode, setBroadcastMode] = useState(false);
  const [broadcastChannelId, setBroadcastChannelId] = useState<number | null>(null);
  const [soloChannelId, setSoloChannelId] = useState<number | null>(null);
  const [primaryChartId, setPrimaryChartId] = useState<number | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<ConflictEvent | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conflictEventCount, setConflictEventCount] = useState(0);
  const [conflictLastUpdated, setConflictLastUpdated] = useState<Date | null>(null);
  // Left panel: which sub-panel is shown
  const [leftPanel, setLeftPanel] = useState<"news-video" | "news-text" | "social" | "analytics">("news-text");
  // Right panel: map expanded or compact
  const [mapExpanded, setMapExpanded] = useState(false);

  const activeChannels = useMemo(() => channels ?? [], [channels]);
  const activeMarkets = useMemo(() => marketStreams ?? [], [marketStreams]);
  const activeXAccounts = useMemo(() => xAccounts ?? [], [xAccounts]);
  const tvCharts = useMemo(() => activeMarkets.filter(m => m.type === "tradingview"), [activeMarkets]);
  const ytStreams = useMemo(() => activeMarkets.filter(m => m.type === "youtube"), [activeMarkets]);

  // Auto-select first TradingView chart as primary when data loads
  useEffect(() => {
    if (primaryChartId === null && tvCharts.length > 0) {
      // Default primary: Oil (CL=F) if present, else first chart
      const oil = tvCharts.find(c => c.symbol?.includes("CL") || c.title?.toLowerCase().includes("oil"));
      setPrimaryChartId((oil ?? tvCharts[0]).id);
    }
  }, [tvCharts, primaryChartId]);

  // Auto-select first active channel for broadcast mode
  useEffect(() => {
    if (broadcastMode && broadcastChannelId === null) {
      const first = activeChannels.find(c => c.isActive);
      if (first) setBroadcastChannelId(first.id);
    }
  }, [broadcastMode, broadcastChannelId, activeChannels]);

  const broadcastChannel = useMemo(
    () => activeChannels.find(c => c.id === broadcastChannelId) ?? null,
    [activeChannels, broadcastChannelId]
  );

  const handleEventSelect = useCallback((event: ConflictEvent) => {
    setSelectedEvent(event);
    setSidebarOpen(true);
  }, []);

  const handleEventCountChange = useCallback((count: number) => {
    setConflictEventCount(count);
  }, []);

  const handleLastUpdatedChange = useCallback((date: Date) => {
    setConflictLastUpdated(date);
  }, []);

  // ── Viewport height calculation ────────────────────────────────────────────
  // statusBar(28) + navBar(44) + marketStrip(32) = 104px chrome
  const CHROME_H = 104;

  return (
    <div className="flex flex-col" style={{ height: "100dvh", background: "oklch(0.08 0.008 260)", overflow: "hidden" }}>

      {/* ── 1. Status Bar (28px) ─────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-3 px-3 shrink-0"
        style={{ height: "28px", background: "oklch(0.065 0.006 260)", borderBottom: "1px solid oklch(0.14 0.012 260)" }}
      >
                {/* Market price ticker — fills most of the bar */}
        <div className="flex-1 overflow-hidden">
          <MarketPriceTicker />
        </div>
        {/* Conflict event count */}
        {conflictEventCount > 0 && (
          <>
            <div className="w-px h-3 shrink-0" style={{ background: "oklch(0.20 0.015 260)" }} />
            <div className="flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "#ff3b30", boxShadow: "0 0 4px #ff3b30" }} />
              <span className="text-[10px] text-muted-foreground">
                <span className="text-foreground font-medium">{conflictEventCount}</span> events
              </span>
            </div>
          </>
        )}
        {/* UTC clock */}
        <div className="w-px h-3 shrink-0" style={{ background: "oklch(0.20 0.015 260)" }} />
        <UtcClock />
        {/* Admin link */}
        {user?.role === "admin" && (
          <>
            <div className="w-px h-3 shrink-0" style={{ background: "oklch(0.20 0.015 260)" }} />
            <Link href="/admin">
              <button className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                style={{ border: "1px solid oklch(0.22 0.015 260)" }}>
                <Settings className="w-2.5 h-2.5" /> Admin
              </button>
            </Link>
          </>
        )}
      </div>

      {/* ── 2. Navigation Bar (44px) ─────────────────────────────────────────── */}
      <header
        className="flex items-center shrink-0"
        style={{ height: "44px", background: "oklch(0.10 0.01 260)", borderBottom: "1px solid oklch(0.20 0.015 260)" }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2 px-3 border-r shrink-0" style={{ height: "100%", borderColor: "oklch(0.20 0.015 260)" }}>
          <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: "oklch(0.65 0.18 250)" }}>
            <Tv2 className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <h1 className="text-xs font-bold text-foreground tracking-wide leading-tight">Sentinel</h1>
            <p className="text-[9px] text-muted-foreground leading-tight">Live Intelligence</p>
          </div>
        </div>

        {/* Left panel tabs */}
        <div className="flex items-stretch h-full border-r shrink-0" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
          {[
            { id: "news-text" as const, label: "Headlines", icon: <Newspaper className="w-3 h-3" /> },
            { id: "news-video" as const, label: "Live Video", icon: <Tv2 className="w-3 h-3" /> },
            { id: "social" as const, label: "Social", icon: <XLogo className="w-3 h-3" /> },
            { id: "analytics" as const, label: "Analytics", icon: <TrendingUp className="w-3 h-3" /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setLeftPanel(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 text-xs font-medium transition-all border-b-2",
                leftPanel === tab.id
                  ? "text-foreground border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              )}
              style={{ background: leftPanel === tab.id ? "oklch(0.65 0.18 250 / 0.08)" : "transparent" }}
            >
              <span className={leftPanel === tab.id ? "text-primary" : "text-muted-foreground"}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Right panel tabs */}
        <div className="flex items-stretch h-full ml-auto border-l shrink-0" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
          {[
            { id: false, label: "Overview",  icon: <MapIcon className="w-3 h-3" /> },
            { id: true,  label: "Map Focus", icon: <Maximize2 className="w-3 h-3" /> },
          ].map(tab => (
            <button
              key={String(tab.id)}
              onClick={() => setMapExpanded(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 text-xs font-medium transition-all border-b-2",
                mapExpanded === tab.id
                  ? "text-foreground border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              )}
              style={{ background: mapExpanded === tab.id ? "oklch(0.65 0.18 250 / 0.08)" : "transparent" }}
            >
              <span className={mapExpanded === tab.id ? "text-primary" : "text-muted-foreground"}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* ── 3. Two-column fixed viewport ─────────────────────────────────────── */}
      <div
        className="flex flex-1 overflow-hidden"
        style={{ height: `calc(100dvh - ${CHROME_H}px)` }}
      >

        {/* ── LEFT COLUMN (40%) ─────────────────────────────────────────────── */}
        <div
          className="flex flex-col border-r overflow-hidden"
          style={{
            width: broadcastMode ? "55%" : leftPanel === "news-video" ? "45%" : "40%",
            borderColor: "oklch(0.20 0.015 260)",
            transition: "width 0.3s ease",
          }}
        >
          {/* BROADCAST MODE: single video player */}
          {broadcastMode ? (
            <div className="flex flex-col h-full">
              <PanelHeader
                icon={<Tv2 className="w-3.5 h-3.5" />}
                label={broadcastChannel?.title ?? "Broadcast"}
                badge={
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-widest"
                    style={{ background: "oklch(0.65 0.18 15 / 0.2)", color: "#ff6b6b", border: "1px solid oklch(0.65 0.18 15 / 0.4)" }}>
                    LIVE
                  </span>
                }
              />
              <div className="flex-1 overflow-hidden">
                {broadcastChannel ? (
                  <CardShell style={{ height: "100%", borderRadius: 0, border: "none" }}>
                    <ChannelCard
                      channel={broadcastChannel}
                      isSoloed={false}
                      soloChannelId={null}
                      onSolo={() => {}}
                      onClearSolo={() => {}}
                    />
                  </CardShell>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground text-xs">
                    No channel selected
                  </div>
                )}
              </div>
              <ChannelSelectorStrip
                channels={activeChannels}
                activeId={broadcastChannelId}
                onSelect={setBroadcastChannelId}
              />
            </div>
          ) : leftPanel === "news-text" ? (
            /* TEXT HEADLINES */
            <div className="flex flex-col h-full" style={{ background: "oklch(0.09 0.008 260)" }}>
              <NewsHeadlineFeed />
            </div>
          ) : leftPanel === "news-video" ? (
            /* VIDEO GRID */
            <div className="flex flex-col h-full">
              <PanelHeader
                icon={<Tv2 className="w-3.5 h-3.5" />}
                label="Live Video"
                badge={
                  <span className="text-[10px] text-muted-foreground">
                    {activeChannels.filter(c => c.isActive).length} channels
                  </span>
                }
                actions={
                  <button
                    onClick={() => setBroadcastMode(m => !m)}
                    className={cn(
                      "flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded transition-colors",
                      broadcastMode ? "text-white" : "text-muted-foreground hover:text-foreground"
                    )}
                    style={{
                      background: broadcastMode ? "oklch(0.65 0.18 15 / 0.25)" : "oklch(0.13 0.01 260)",
                      border: `1px solid ${broadcastMode ? "oklch(0.65 0.18 15 / 0.5)" : "oklch(0.22 0.015 260)"}`,
                    }}
                    title="Toggle broadcast mode"
                  >
                    {broadcastMode ? <Minimize2 className="w-2.5 h-2.5" /> : <Maximize2 className="w-2.5 h-2.5" />}
                    {broadcastMode ? "Exit" : "Broadcast"}
                  </button>
                }
              />
              <div className="flex-1 overflow-y-auto p-2 space-y-3">
                {channelsLoading || marketsLoading ? (
                  <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs">Loading channels...</span>
                  </div>
                ) : activeChannels.length === 0 && ytStreams.length === 0 ? (
                  <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">No channels configured.</div>
                ) : (
                  <>
                    {/* News channels */}
                    {activeChannels.length > 0 && (
                      <div>
                        {ytStreams.length > 0 && (
                          <p className="text-[9px] uppercase tracking-widest text-muted-foreground mb-1.5 px-0.5">News Channels</p>
                        )}
                        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(2, 1fr)", gridAutoRows: "160px" }}>
                          {activeChannels.map(channel => (
                            <CardShell key={channel.id} style={{ height: "160px" }}>
                              <ChannelCard
                                channel={channel}
                                isSoloed={soloChannelId === channel.id}
                                soloChannelId={soloChannelId}
                                onSolo={setSoloChannelId}
                                onClearSolo={() => setSoloChannelId(null)}
                              />
                            </CardShell>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* Financial streams (Bloomberg, CNBC) — moved from Markets */}
                    {ytStreams.length > 0 && (
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-muted-foreground mb-1.5 px-0.5">Financial Streams</p>
                        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(ytStreams.length, 2)}, 1fr)`, gridAutoRows: "200px" }}>
                          {ytStreams.map(stream => (
                            <CardShell key={stream.id} style={{ height: "200px" }}>
                              <MarketCard stream={stream} />
                            </CardShell>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : leftPanel === "social" ? (
            /* SOCIAL / X FEEDS */
            <div className="flex flex-col h-full">
              <PanelHeader
                icon={<XLogo className="w-3.5 h-3.5" />}
                label="Social Signals"
                badge={
                  <span className="text-[10px] text-muted-foreground">
                    {activeXAccounts.filter(a => a.isActive).length} feeds
                  </span>
                }
              />
              <div className="flex-1 overflow-y-auto p-2">
                {xLoading ? (
                  <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs">Loading feeds...</span>
                  </div>
                ) : activeXAccounts.length === 0 ? (
                  <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">No X accounts configured.</div>
                ) : (
                  <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gridAutoRows: "280px" }}>
                    {activeXAccounts.map(account => (
                      <CardShell key={account.id} style={{ height: "420px" }}>
                        <XTimelineCard account={account} tweets={tweets ?? []} isLoading={tweetsLoading} />
                      </CardShell>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ANALYTICS — Coming Soon */
            <div className="flex flex-col h-full">
              <PanelHeader
                icon={<TrendingUp className="w-3.5 h-3.5" />}
                label="Analytics"
              />
              <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ background: "oklch(0.55 0.18 250 / 0.12)", border: "1px solid oklch(0.55 0.18 250 / 0.25)" }}
                >
                  <TrendingUp className="w-7 h-7" style={{ color: "oklch(0.65 0.18 250)" }} />
                </div>
                <div className="text-center">
                  <h3 className="text-sm font-bold text-foreground mb-1">Analytics</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-[220px]">
                    Event trend analysis, conflict heatmaps, and market correlation charts are coming soon.
                  </p>
                </div>
                <span
                  className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full"
                  style={{ background: "oklch(0.55 0.18 250 / 0.12)", color: "oklch(0.65 0.18 250)", border: "1px solid oklch(0.55 0.18 250 / 0.3)" }}
                >
                  Coming Soon
                </span>
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN (60%) ────────────────────────────────────────────── */}
        <div
          className="flex flex-col overflow-hidden"
          style={{ flex: 1, transition: "all 0.3s ease" }}
        >
          {/* Conflict Map */}
          <div
            className="shrink-0 border-b overflow-hidden"
            style={{
              height: mapExpanded ? "100%" : "55%",
              borderColor: "oklch(0.20 0.015 260)",
              transition: "height 0.3s ease",
            }}
          >
            <PanelHeader
              icon={<MapIcon className="w-3.5 h-3.5" />}
              label="Conflict Map"
              badge={
                conflictEventCount > 0 ? (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full"
                    style={{ background: "oklch(0.65 0.18 15 / 0.15)", color: "oklch(0.75 0.18 15)", border: "1px solid oklch(0.65 0.18 15 / 0.3)" }}>
                    {conflictEventCount} events
                  </span>
                ) : undefined
              }
              actions={
                <button
                  onClick={() => setMapExpanded(e => !e)}
                  className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                  title={mapExpanded ? "Compact map" : "Expand map"}
                >
                  {mapExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                </button>
              }
            />
            <ConflictMap
              style={{ height: "calc(100% - 34px)", width: "100%" }}
              onEventSelect={handleEventSelect}
              onEventCountChange={handleEventCountChange}
              onLastUpdatedChange={handleLastUpdatedChange}
            />
          </div>

          {/* Markets — Option B: instrument strip + full-height single chart */}
          {!mapExpanded && (
            <div className="flex-1 overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
              <PanelHeader
                icon={<TrendingUp className="w-3.5 h-3.5" />}
                label="Markets"
              />
              {marketsLoading ? (
                <div className="flex items-center justify-center h-24 gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-xs">Loading markets...</span>
                </div>
              ) : tvCharts.length === 0 ? (
                <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">No charts configured.</div>
              ) : (() => {
                const primary = tvCharts.find(c => c.id === primaryChartId) ?? tvCharts[0];
                const priceMap = new Map((livePrices ?? []).map(p => [p.symbol, p]));
                return (
                  <>
                    {/* ── Instrument Selector Strip ───────────────────────── */}
                    <div
                      className="shrink-0 overflow-x-auto"
                      style={{ borderBottom: "1px solid oklch(0.18 0.012 260)", background: "oklch(0.095 0.009 260)" }}
                    >
                      <div className="flex items-stretch" style={{ minWidth: "max-content" }}>
                        {tvCharts.map(chart => {
                          const isSelected = chart.id === primary.id;
                          const priceEntry = priceMap.get(chart.symbol ?? '') ?? null;
                          const isUp = (priceEntry?.changePercent ?? 0) >= 0;
                          const dirColor = isUp ? "#34d399" : "#f87171";
                          const pct = priceEntry?.changePercent != null
                            ? `${isUp ? "+" : ""}${priceEntry.changePercent.toFixed(2)}%`
                            : null;
                          const price = priceEntry?.price != null
                            ? priceEntry.price >= 10000
                              ? priceEntry.price.toLocaleString("en-US", { maximumFractionDigits: 0 })
                              : priceEntry.price >= 1000
                              ? priceEntry.price.toLocaleString("en-US", { maximumFractionDigits: 1 })
                              : priceEntry.price.toFixed(chart.symbol === 'EURUSD=X' ? 4 : 2)
                            : null;
                          const sparkEntry = (stripSparklines ?? []).find(s => s.symbol === chart.symbol);
                          const sparkPoints = sparkEntry?.points ?? [];
                          return (
                            <button
                              key={chart.id}
                              onClick={() => setPrimaryChartId(chart.id)}
                              className="flex flex-col items-start px-3 py-2 transition-colors shrink-0"
                              style={{
                                background: isSelected ? "oklch(0.13 0.012 260)" : "transparent",
                                borderRight: "1px solid oklch(0.18 0.012 260)",
                                borderBottom: isSelected ? "2px solid oklch(0.65 0.18 250)" : "2px solid transparent",
                                minWidth: "100px",
                              }}
                            >
                              <div className="flex items-center gap-1.5 w-full">
                                <span
                                  className="text-[11px] font-bold truncate"
                                  style={{ color: isSelected ? "oklch(0.85 0.05 260)" : "oklch(0.55 0.03 260)" }}
                                >
                                  {chart.title}
                                </span>
                                {priceEntry && (
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0 ml-auto"
                                    style={{
                                      background: isMarketOpen(chart.symbol ?? '') ? "#34d399" : "oklch(0.35 0.01 260)",
                                      boxShadow: isMarketOpen(chart.symbol ?? '') ? "0 0 4px #34d399" : "none",
                                    }}
                                    title={isMarketOpen(chart.symbol ?? '') ? "Market open" : "Market closed"}
                                  />
                                )}
                              </div>
                              {price && (
                                <span className="text-[13px] font-bold text-foreground leading-tight mt-0.5">{price}</span>
                              )}
                              {pct && (
                                <span className="text-[10px] font-medium leading-tight" style={{ color: dirColor }}>{pct}</span>
                              )}
                              {sparkPoints.length > 1 && (
                                <div className="w-full mt-1" style={{ height: "24px" }}>
                                  <PriceSparkline points={sparkPoints} color={dirColor} />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {/* ── Full-height chart ─────────────────────────────────── */}
                    <div className="flex-1 overflow-hidden" style={{ minHeight: 0 }}>
                      <CardShell key={`chart-${primary.id}`} style={{ height: "100%", borderRadius: 0, border: "none" }}>
                        <MarketCard stream={primary} />
                      </CardShell>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </div>
      {/* ── Event Detail Sidebarr ─────────────────────────────────────────────── */}
      <EventDetailSidebar
        event={selectedEvent}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
    </div>
  );
}
