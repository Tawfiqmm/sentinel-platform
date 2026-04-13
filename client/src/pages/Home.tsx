import { trpc } from "@/lib/trpc";
import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import ChannelCard from "@/components/ChannelCard";
import MarketCard from "@/components/MarketCard";
import XTimelineCard from "@/components/XTimelineCard";
import ConflictMap, { ConflictEvent, getEventColor } from "@/components/ConflictMap";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  Settings, Tv2, Loader2, VolumeX, TrendingUp,
  Map as MapIcon, ExternalLink, AlertTriangle,
  Radio, Clock, Maximize2, Minimize2, RefreshCw,
  Newspaper, ChevronDown, ChevronUp, ArrowUpRight,
  Flag, User, ChevronRight, MessageSquare, Send,
  Zap, BarChart2, Target, ShieldAlert, Eye,
  CheckCircle2, Lock, X as XIcon,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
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
  const hhmm = time.toUTCString().slice(17, 22); // HH:MM
  const ss = time.toUTCString().slice(22, 25);   // :SS
  return (
    <span className="shrink-0">
      <span className="clock-hhmm">{hhmm}</span>
      <span className="clock-seconds">{ss} UTC</span>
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

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center gap-2 text-[10px]" style={{ color: "#3d5269" }}>
        <span>Prices unavailable</span>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors"
          style={{ color: "#4a9eff", border: "1px solid rgba(74,158,255,0.3)", fontSize: "9px", fontFamily: "'JetBrains Mono', monospace" }}
          title="Retry fetching prices"
        >
          <RefreshCw className="w-2.5 h-2.5" />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center overflow-x-auto">
      {data.map((item, idx) => {
        const isUp = (item.changePercent ?? 0) >= 0;
        const dirColor = isUp ? "#34d399" : "#f87171";
        const pct = item.changePercent != null ? `${isUp ? "+" : ""}${item.changePercent.toFixed(2)}%` : null;
        const price = item.price != null
          ? item.price >= 10000
            ? item.price.toLocaleString("en-US", { maximumFractionDigits: 0 })
            : item.price >= 1000
            ? item.price.toLocaleString("en-US", { maximumFractionDigits: 1 })
            : item.price.toFixed(item.label === "EUR/USD" ? 4 : 2)
          : "—";
        const open = isMarketOpen(item.symbol);
        return (
          <div key={item.symbol} className="flex items-center shrink-0">
            {/* Divider before each group (except first) */}
            {idx > 0 && <div className="ticker-divider" />}
            {/* Three-tier layout: name / price / change */}
            <div className="flex flex-col" style={{ gap: "1px" }}>
              <div className="flex items-center gap-1">
                {/* Market open/closed dot */}
                <span
                  className="w-1 h-1 rounded-full shrink-0"
                  style={{ background: open ? "#34d399" : "#1e2d40", boxShadow: open ? "0 0 3px #34d399" : "none" }}
                  title={open ? "Market open" : "Market closed"}
                />
                <span className="ticker-instrument-name">{item.label}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="ticker-price">{price}</span>
                {pct && (
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: dirColor, lineHeight: 1 }}>{pct}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <button
        onClick={() => refetch()}
        className="ml-2 p-0.5 rounded shrink-0 transition-colors"
        style={{ color: "#3d5269" }}
        onMouseEnter={e => (e.currentTarget.style.color = "#c8d6e5")}
        onMouseLeave={e => (e.currentTarget.style.color = "#3d5269")}
        title="Refresh prices"
      >
        <RefreshCw className="w-2.5 h-2.5" />
      </button>
    </div>
  );
}

// ─── Source credibility tier lookup ─────────────────────────────────────────
const TIER1_SOURCES = ["reuters", "associated press", "ap", "bloomberg", "bbc", "bbc news"];
const TIER2_SOURCES = ["al jazeera", "al jazeera english", "france 24", "france24", "the guardian", "financial times", "ft"];
function getSourceTier(source: string | undefined): "tier1" | "tier2" | "tier3" {
  if (!source) return "tier3";
  const s = source.toLowerCase();
  if (TIER1_SOURCES.some(t => s.includes(t))) return "tier1";
  if (TIER2_SOURCES.some(t => s.includes(t))) return "tier2";
  return "tier3";
}
function CredibilityDot({ tier }: { tier: "tier1" | "tier2" | "tier3" }) {
  const colors = { tier1: "#34d399", tier2: "#f59e0b", tier3: "#f87171" };
  const labels = { tier1: "Tier 1 — High credibility", tier2: "Tier 2 — Moderate credibility", tier3: "Tier 3 — Opinion/narrative" };
  return (
    <span
      className="w-1.5 h-1.5 rounded-full shrink-0"
      style={{ background: colors[tier], boxShadow: `0 0 4px ${colors[tier]}80`, marginTop: "3px", flexShrink: 0 }}
      title={labels[tier]}
    />
  );
}

// ─── News Headline Feed ───────────────────────────────────────────────────────
const NEWS_TOPICS = [
  { id: "world",    label: "World" },
  { id: "mideast",  label: "Middle East" },
  { id: "ukraine",  label: "Ukraine" },
  { id: "business", label: "Business" },
] as const;
type NewsTopic = typeof NEWS_TOPICS[number]["id"] | "flagged";

const ACTIVE_ANALYSIS_NAME = "US\u2013Iran";

function NewsHeadlineFeed({ onGoToAnalytics }: { onGoToAnalytics: () => void }) {
  const [topic, setTopic] = useState<NewsTopic>("world");
  const { data, isLoading, refetch } = trpc.newsFeed.headlines.useQuery(
    { topic: topic === "flagged" ? "world" : topic, limit: 30 },
    { refetchInterval: 5 * 60 * 1000, staleTime: 2 * 60 * 1000, enabled: topic !== "flagged" }
  );
  const { data: flaggedData, isLoading: flaggedLoading, refetch: refetchFlagged } = trpc.headlines.flagged.useQuery(
    undefined, { staleTime: 60 * 1000 }
  );
  const flagMutation = trpc.headlines.flag.useMutation({ onSuccess: () => refetchFlagged() });
  const unflagMutation = trpc.headlines.unflag.useMutation({ onSuccess: () => refetchFlagged() });
  const utils = trpc.useUtils();
  const { user } = useAuth();

  const flaggedUrls = useMemo(() => new Set((flaggedData ?? []).map(f => f.url)), [flaggedData]);

  const formatTime = (pubDate: string) => {
    try {
      const d = new Date(pubDate);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch { return ""; }
  };

  const displayItems = topic === "flagged"
    ? (flaggedData ?? []).map(f => ({ title: f.title, link: f.url, source: f.source ?? undefined, pubDate: f.flaggedAt?.toString() }))
    : (data?.items ?? []);

  const isDisplayLoading = topic === "flagged" ? flaggedLoading : isLoading;

  return (
    <div className="flex flex-col h-full">
      <PanelHeader
        icon={<Newspaper className="w-3.5 h-3.5" />}
        label="Headlines"
        actions={
          <button onClick={() => topic === "flagged" ? refetchFlagged() : refetch()} className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors" title="Refresh">
            <RefreshCw className="w-3 h-3" />
          </button>
        }
      />

      {/* Topic tabs */}
      <div className="flex items-center gap-0 shrink-0 overflow-x-auto"
        style={{ borderBottom: "1px solid oklch(0.18 0.012 260)", background: "oklch(0.08 0.008 260)" }}>
        {([...NEWS_TOPICS, { id: "flagged" as const, label: "Flagged" }]).map(t => (
          <button
            key={t.id}
            onClick={() => setTopic(t.id)}
            className={cn(
              "px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest transition-colors shrink-0 border-b-2 flex items-center gap-1",
              topic === t.id
                ? t.id === "flagged" ? "text-amber-400 border-amber-400" : "text-foreground border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground"
            )}
          >
            {t.id === "flagged" && <Flag className="w-2.5 h-2.5" />}
            {t.label}
            {t.id === "flagged" && (flaggedData?.length ?? 0) > 0 && (
              <span className="ml-0.5 text-[9px] px-1 py-0 rounded-full font-bold"
                style={{ background: "oklch(0.65 0.18 50 / 0.25)", color: "#f59e0b" }}>
                {flaggedData!.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Headlines list */}
      <div className="flex-1 overflow-y-auto">
        {isDisplayLoading ? (
          <div className="flex items-center justify-center h-24 gap-2 text-muted-foreground">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="text-xs">Loading headlines...</span>
          </div>
        ) : !displayItems.length ? (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">
            {topic === "flagged" ? "No flagged headlines yet" : "No headlines available"}
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: "oklch(0.15 0.012 260)" }}>
            {displayItems.map((item, i) => {
              const tier = getSourceTier(item.source);
              const isFlagged = flaggedUrls.has(item.link ?? "");
              return (
                <div key={i} className="flex items-start gap-2 px-3 py-2 group relative" style={{ borderBottom: "1px solid oklch(0.12 0.01 260)" }} onMouseEnter={e => (e.currentTarget.style.background = "oklch(0.12 0.01 260)")} onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                  {/* Credibility dot */}
                  <CredibilityDot tier={tier} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-1.5 flex-wrap">
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-medium leading-snug transition-colors line-clamp-2 flex-1" style={{ color: "oklch(0.82 0.03 260)", fontFamily: "'Inter', sans-serif" }}
                      >
                        {item.title}
                      </a>
                      {isFlagged && (
                        <button
                          onClick={(e) => { e.stopPropagation(); onGoToAnalytics(); }}
                          className="shrink-0 text-[9px] px-1.5 py-0.5 rounded font-medium transition-colors"
                          style={{ background: "oklch(0.55 0.18 250 / 0.2)", color: "oklch(0.75 0.18 250)", border: "1px solid oklch(0.55 0.18 250 / 0.4)" }}
                          title="View in Analytics"
                        >
                          {ACTIVE_ANALYSIS_NAME}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {item.source && (
                        <span className="text-[9px] font-mono uppercase tracking-widest shrink-0" style={{ color: "oklch(0.45 0.02 260)" }}>{item.source}</span>
                      )}
                      {item.pubDate && (
                        <span className="text-[9px] font-mono shrink-0" style={{ color: "oklch(0.38 0.015 260)" }}>{formatTime(item.pubDate)}</span>
                      )}
                    </div>
                  </div>
                  {/* Admin flag toggle */}
                  {user?.role === "admin" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isFlagged) {
                          unflagMutation.mutate({ url: item.link ?? "" });
                        } else {
                          flagMutation.mutate({ url: item.link ?? "", title: item.title, source: item.source });
                        }
                      }}
                      className="shrink-0 p-0.5 rounded transition-colors"
                      style={{ color: isFlagged ? "#f59e0b" : "oklch(0.35 0.01 260)" }}
                      title={isFlagged ? "Unflag headline" : "Flag headline"}
                    >
                      <Flag className="w-2.5 h-2.5" />
                    </button>
                  )}
                  <a href={item.link} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                    <ArrowUpRight className="w-3 h-3 text-muted-foreground group-hover:text-primary shrink-0 mt-0.5 transition-colors" />
                  </a>
                </div>
              );
            })}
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

// ─── Stance label config ─────────────────────────────────────────────────────
const STANCE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  bullish:  { label: "Bullish",      color: "#34d399", bg: "oklch(0.55 0.18 160 / 0.15)" },
  bearish:  { label: "Bearish",      color: "#f87171", bg: "oklch(0.55 0.18 15 / 0.15)" },
  neutral:  { label: "Neutral",      color: "oklch(0.60 0.02 260)", bg: "oklch(0.20 0.01 260)" },
  unknown:  { label: "Unknown",      color: "oklch(0.50 0.02 260)", bg: "oklch(0.15 0.01 260)" },
  // Legacy values from spec
  institutional: { label: "Institutional", color: "#60a5fa", bg: "oklch(0.55 0.18 250 / 0.15)" },
  "pro-narrative": { label: "Pro-Narrative", color: "#f59e0b", bg: "oklch(0.55 0.18 50 / 0.15)" },
  official:  { label: "Official",    color: "#34d399", bg: "oklch(0.55 0.18 160 / 0.15)" },
};

function StancePill({ stance }: { stance: string }) {
  const cfg = STANCE_CONFIG[stance] ?? STANCE_CONFIG.unknown;
  return (
    <span
      className="stance-badge text-[9px] font-bold px-1.5 py-0.5 rounded"
      style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.color}40` }}
    >
      {cfg.label}
    </span>
  );
}

// ─── Intelligence Panel (Analytics tab) ─────────────────────────────────────────────────
// ─── Colour helpers for scenario letters ─────────────────────────────────────
function scenarioColor(id: string) {
  if (id === "A") return "#34d399"; // green
  if (id === "B") return "#60a5fa"; // blue
  if (id === "C") return "#f87171"; // red
  return "#94a3b8";
}

// ─── Severity colours for trip-wires ─────────────────────────────────────────
function normaliseSeverity(raw: string): string {
  const s = (raw ?? "").toUpperCase();
  if (s === "ACTIVE" || s === "HIGH" || s === "URGENT") return "CRITICAL";
  if (s === "MEDIUM" || s === "MODERATE") return "WATCH";
  if (s === "LOW" || s === "GREEN" || s === "CLEAR") return "POSITIVE";
  if (["CRITICAL", "WATCH", "POSITIVE"].includes(s)) return s;
  return "CRITICAL"; // safe fallback
}
function tripwireStyle(severity: string) {
  const s = normaliseSeverity(severity);
  if (s === "CRITICAL") return { border: "#f87171", bg: "rgba(248,113,113,0.07)", text: "#f87171" };
  if (s === "WATCH")    return { border: "#f59e0b", bg: "rgba(245,158,11,0.07)",  text: "#f59e0b" };
  if (s === "POSITIVE") return { border: "#34d399", bg: "rgba(52,211,153,0.07)",  text: "#34d399" };
  return { border: "#7a95b0", bg: "rgba(122,149,176,0.07)", text: "#7a95b0" };
}

// ─── Actor credibility bar colour ─────────────────────────────────────────────
function actorBarColor(color: string) {
  if (color === "green")  return "#34d399";
  if (color === "blue")   return "#60a5fa";
  if (color === "amber")  return "#f59e0b";
  if (color === "red")    return "#f87171";
  return "#7a95b0";
}

// ─── Assumption status badge ──────────────────────────────────────────────────
function assumptionBadge(status: string) {
  if (status === "FRAGILE") return { bg: "rgba(248,113,113,0.18)", color: "#f87171", border: "rgba(248,113,113,0.35)" };
  if (status === "MEDIUM")  return { bg: "rgba(245,158,11,0.18)",  color: "#f59e0b", border: "rgba(245,158,11,0.35)" };
  if (status === "SOLID")   return { bg: "rgba(52,211,153,0.18)",  color: "#34d399", border: "rgba(52,211,153,0.35)" };
  return { bg: "rgba(122,149,176,0.1)", color: "#7a95b0", border: "rgba(122,149,176,0.2)" };
}

// ─── Dot colour for signals ───────────────────────────────────────────────────
function signalDotColor(c: string) {
  if (c === "green")  return "#34d399";
  if (c === "blue")   return "#60a5fa";
  if (c === "amber")  return "#f59e0b";
  if (c === "red")    return "#f87171";
  return "#7a95b0";
}

// ─── Signal volume bar chart (SVG, flat 2D, y-axis from zero) ─────────────────
function SignalVolumeChart({ volumes }: { volumes: number[] }) {
  const max = Math.max(...volumes, 1);
  const first12avg = volumes.slice(0, 12).reduce((a, b) => a + b, 0) / 12;
  const last4avg   = volumes.slice(12).reduce((a, b) => a + b, 0) / 4;
  const isSpike    = last4avg > first12avg * 1.3;
  const W = 280, H = 56, barW = 14, gap = 4;
  return (
    <div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ display: "block" }}>
        {volumes.map((v, i) => {
          const barH = Math.round((v / max) * (H - 4));
          const x = i * (barW + gap);
          const y = H - barH;
          const isLast4 = i >= 12;
          const fill = isLast4 && isSpike ? "#f87171" : "#3b82f6";
          return <rect key={i} x={x} y={y} width={barW} height={barH} fill={fill} rx={1} />;
        })}
      </svg>
      <p className="text-[9px] mt-1" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>
        Signal volume 48h rolling · {isSpike ? <span style={{ color: "#f87171" }}>spike pattern = escalation indicator</span> : "no spike detected"}
      </p>
    </div>
  );
}

// ─── Source bias bar ──────────────────────────────────────────────────────────
function SourceBiasBar({ pro, neutral, anti }: { pro: number; neutral: number; anti: number }) {
  const warn = pro > 60 || anti > 60;
  return (
    <div>
      <div className="flex w-full rounded overflow-hidden" style={{ height: "16px" }}>
        <div style={{ width: `${pro}%`, background: "#f87171", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="text-[8px] font-bold" style={{ color: "#07090d" }}>{pro}%</span>
        </div>
        <div style={{ width: `${neutral}%`, background: "#34d399", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="text-[8px] font-bold" style={{ color: "#07090d" }}>{neutral}%</span>
        </div>
        <div style={{ width: `${anti}%`, background: "#60a5fa", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="text-[8px] font-bold" style={{ color: "#07090d" }}>{anti}%</span>
        </div>
      </div>
      <div className="flex gap-3 mt-1">
        <span className="text-[9px]" style={{ color: "#f87171" }}>Pro-narrative</span>
        <span className="text-[9px]" style={{ color: "#34d399" }}>Neutral</span>
        <span className="text-[9px]" style={{ color: "#60a5fa" }}>Anti-narrative</span>
      </div>
      {warn && (
        <p className="text-[9px] mt-1" style={{ color: "#f59e0b" }}>
          Warning: Dominant bias — confidence reduced.
        </p>
      )}
    </div>
  );
}

// ─── STRATEGOS Active Badge (header) ───────────────────────────────────────────────────────────────────────
function StrategosActiveBadge() {
  const { data: allAnalyses } = trpc.intelligence.listActive.useQuery();
  const count = allAnalyses?.length ?? 0;
  return (
    <div className="flex items-center gap-1.5 px-3 border-r shrink-0" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
      <span className="strategos-dot shrink-0" style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#34d399", display: "inline-block", boxShadow: "0 0 4px #34d39980" }} />
      <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#34d399", fontFamily: "'Syne', sans-serif" }}>STRATEGOS</span>
      <span className="text-[9px]" style={{ color: "oklch(0.40 0.02 260)" }}>
        {count > 0 ? `${count} corridor${count !== 1 ? "s" : ""} active` : "Active"}
      </span>
    </div>
  );
}

function IntelligencePanel() {
  const [view, setView] = useState<"panel" | "chat">("panel");
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([])
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  // Multi-corridor: track selected analysis ID
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // Calibration close dialog
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [calibPredicted, setCalibPredicted] = useState("");
  const [calibOutcome, setCalibOutcome] = useState("");
  const [calibScore, setCalibScore] = useState("");
  const { user } = useAuth();

  // Load all active analyses for corridor selector
  const { data: allAnalyses, isLoading: allLoading } = trpc.intelligence.listActive.useQuery();

  // Determine which analysis to show: selected or first
  const analysisId = selectedId ?? allAnalyses?.[0]?.id ?? null;
  const { data: analysis, isLoading: analysisLoading } = trpc.intelligence.getById.useQuery(
    { id: analysisId! },
    { enabled: analysisId !== null }
  );

  // Auto-select first analysis when list loads
  useEffect(() => {
    if (selectedId === null && allAnalyses && allAnalyses.length > 0) {
      setSelectedId(allAnalyses[0].id);
    }
  }, [allAnalyses, selectedId]);

  // Reset chat when switching corridors
  useEffect(() => {
    setChatMessages([]);
  }, [selectedId]);

  const chatMutation = trpc.intelligence.chat.useMutation();
  const closeMutation = trpc.intelligence.close.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Live STRATEGOS chat wired to AI pipeline
  const sendChat = async () => {
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    setChatInput("");
    const newMessages = [...chatMessages, { role: "user" as const, text }];
    setChatMessages(newMessages);
    setChatLoading(true);
    try {
      const history = newMessages.slice(0, -1).map(m => ({ role: m.role, content: m.text }));
      const result = await chatMutation.mutateAsync({
        message: text,
        analysisId: analysisId ?? undefined,
        history,
      });
      setChatMessages([...newMessages, { role: "assistant" as const, text: result.reply }]);
    } catch {
      setChatMessages([...newMessages, { role: "assistant" as const, text: "STRATEGOS engine unavailable. Please retry." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleClose = async () => {
    if (!analysisId) return;
    const predicted = parseInt(calibPredicted, 10);
    const score = parseInt(calibScore, 10);
    if (isNaN(predicted) || isNaN(score) || !calibOutcome.trim()) return;
    await closeMutation.mutateAsync({ id: analysisId, predictedProbability: predicted, actualOutcome: calibOutcome.trim(), calibrationScore: score });
    setCloseDialogOpen(false);
    setCalibPredicted(""); setCalibOutcome(""); setCalibScore("");
    utils.intelligence.listActive.invalidate();
    utils.intelligence.getById.invalidate({ id: analysisId });
  };

  // Extract payload from DB response
  type Payload = {
    topic?: string; confidence?: string; effective_window_days?: number;
    updated_at?: string; fulcrum_constraint?: string; methodology_note?: string;
    source_bias?: { pro_narrative: number; neutral: number; anti_narrative: number };
    scenarios?: Array<{ id: string; name: string; driver: string; probability: number; probability_range_low: number; probability_range_high: number; window: string; is_base: boolean; market_implication: string }>;
    tripwires?: Array<{ severity: string; title: string; condition: string; scenario_signal: string; probability_update: string; analyst_action: string }>;
    assumptions?: Array<{ text: string; status: string }>;
    alternate_branches?: Array<{ label: string; title: string; probabilities: Record<string, number> }>;
    actor_credibility?: Array<{ name: string; credibility: number; color: string }>;
    signals?: Array<{ dot_color: string; text: string; tag: string; source: string; weight: string; weight_label: string }>;
    signal_volume?: number[];
    market_movements?: Record<string, Array<{ asset: string; direction: string; target: string; note: string }>>;
    analyst_actions?: string[];
  };

  const p: Payload = (analysis?.payload as Payload) ?? {};
  const scenarios = p.scenarios ?? [];
  const tripwires = p.tripwires ?? [];
  const assumptions = p.assumptions ?? [];
  const alternateBranches = p.alternate_branches ?? [];
  const actorCredibility = p.actor_credibility ?? [];
  const signals = (p.signals ?? []).slice(0, 6); // hard cap at 6
  const signalVolume = p.signal_volume ?? [];
  const sourceBias = p.source_bias ?? { pro_narrative: 0, neutral: 0, anti_narrative: 0 };
  const marketMovements = p.market_movements ?? {};
  const analystActions = (p.analyst_actions ?? []).slice(0, 4);
  const baseScenario = scenarios.find(s => s.is_base) ?? scenarios[0];
  const fragileCount = assumptions.filter(a => a.status === "FRAGILE").length;
  const hasFragile = fragileCount > 0;

  // Effective window warning colour
  const windowDays = analysis?.effectiveWindowDays ?? p.effective_window_days ?? 0;
  const windowColor = windowDays < 7 ? "#f87171" : windowDays < 14 ? "#f59e0b" : "#7a95b0";

  // Confidence badge colour
  const confColor = analysis?.confidence === "HIGH" ? "#34d399" : analysis?.confidence === "LOW" ? "#f87171" : "#f59e0b";

  // Quick chips from trip-wire titles
  const QUICK_CHIPS = tripwires.slice(0, 3).map(tw => `What if ${tw.title.toLowerCase()}?`);
  if (QUICK_CHIPS.length < 3) QUICK_CHIPS.push("What are the key signals to watch?");

  if (allLoading || analysisLoading) {
    return (
      <div className="flex flex-col h-full">
        <PanelHeader icon={<TrendingUp className="w-3.5 h-3.5" />} label="Intelligence" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin" style={{ color: "#4a9eff" }} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">

      {/* ─── Corridor Selector — all active analyses ─────────────────────── */}
      {allAnalyses && allAnalyses.length > 1 && (
        <div
          className="flex items-center gap-0 shrink-0 overflow-x-auto"
          style={{ background: "#060a0f", borderBottom: "1px solid #1e2d40", minHeight: "30px" }}
        >
          {allAnalyses.map(a => {
            const isSelected = a.id === selectedId;
            const shortLabel = a.topic.split(":")[0].split("—")[0].trim();
            return (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className="text-[9px] px-3 h-full relative shrink-0 transition-colors"
                style={{
                  height: "30px",
                  color: isSelected ? "#f0f4f8" : "#3d5269",
                  fontFamily: "'JetBrains Mono', monospace",
                  background: isSelected ? "#0c1117" : "transparent",
                  borderRight: "1px solid #1e2d40",
                }}
              >
                {isSelected && (
                  <span className="absolute left-0 top-0 bottom-0 w-[2px]" style={{ background: "#4a9eff" }} />
                )}
                {shortLabel}
              </button>
            );
          })}
          <span className="flex-1" />
          <span className="text-[9px] px-2" style={{ color: "#3d5269", fontFamily: "'JetBrains Mono', monospace" }}>
            {allAnalyses.length} corridors active
          </span>
        </div>
      )}

      {/* ─── Situation Bar ──────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-2 px-3 shrink-0 flex-wrap"
        style={{ minHeight: "40px", background: "#0a0e14", borderBottom: "1px solid #1e2d40", paddingTop: "6px", paddingBottom: "6px" }}
      >
        {analysis ? (
          <>
            <span className="text-[11px] font-semibold truncate" style={{ color: "#f0f4f8", fontFamily: "'Syne', sans-serif" }}>
              {p.topic ?? analysis.topic}
            </span>
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0"
              style={{ background: `${confColor}22`, color: confColor, border: `1px solid ${confColor}55` }}
            >
              {analysis.confidence}
            </span>
            {p.methodology_note && (
              <span className="text-[9px] shrink-0" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>
                {p.methodology_note}
              </span>
            )}
            <span className="flex-1" />
            <span className="text-[9px] shrink-0" style={{ color: windowColor, fontFamily: "'JetBrains Mono', monospace" }}>
              Effective window: {windowDays}d
            </span>
            {p.updated_at && (
              <span className="text-[9px] shrink-0" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>
                Updated: {new Date(p.updated_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
            {user?.role === "admin" && (
              <button
                onClick={() => setCloseDialogOpen(true)}
                className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded shrink-0 transition-colors"
                style={{ background: "#1e2d4044", border: "1px solid #1e2d40", color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}
                title="Close analysis and record calibration"
              >
                <Lock className="w-2.5 h-2.5" />
                Close
              </button>
            )}
          </>
        ) : (
          <span className="text-[10px]" style={{ color: "#7a95b0" }}>No active analysis — contact admin</span>
        )}
      </div>

      {/* ─── Calibration Close Dialog ─────────────────────────────────── */}
      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent style={{ background: "#0c1117", border: "1px solid #1e2d40", color: "#f0f4f8" }}>
          <DialogHeader>
            <DialogTitle style={{ color: "#4a9eff", fontFamily: "'Syne', sans-serif" }}>Close Analysis — Record Calibration</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Analysis</label>
              <p className="text-[11px] mt-1" style={{ color: "#c8d6e5" }}>{analysis?.topic}</p>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Predicted Probability at Close (%)</label>
              <input
                type="number" min="0" max="100"
                value={calibPredicted}
                onChange={e => setCalibPredicted(e.target.value)}
                placeholder="e.g. 45"
                className="w-full mt-1 px-2 py-1.5 rounded text-[11px] outline-none"
                style={{ background: "#0a0e14", border: "1px solid #1e2d40", color: "#f0f4f8", fontFamily: "'JetBrains Mono', monospace" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Actual Outcome</label>
              <Textarea
                value={calibOutcome}
                onChange={e => setCalibOutcome(e.target.value)}
                placeholder="Describe what actually happened…"
                className="mt-1 text-[11px]"
                style={{ background: "#0a0e14", border: "1px solid #1e2d40", color: "#f0f4f8", fontFamily: "'JetBrains Mono', monospace", minHeight: "80px" }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Calibration Score (0–100)</label>
              <input
                type="number" min="0" max="100"
                value={calibScore}
                onChange={e => setCalibScore(e.target.value)}
                placeholder="0 = wrong, 100 = perfect"
                className="w-full mt-1 px-2 py-1.5 rounded text-[11px] outline-none"
                style={{ background: "#0a0e14", border: "1px solid #1e2d40", color: "#f0f4f8", fontFamily: "'JetBrains Mono', monospace" }}
              />
            </div>
          </div>
          <DialogFooter>
            <button
              onClick={() => setCloseDialogOpen(false)}
              className="px-4 py-2 rounded text-[11px] transition-colors"
              style={{ background: "transparent", border: "1px solid #1e2d40", color: "#7a95b0" }}
            >Cancel</button>
            <button
              onClick={handleClose}
              disabled={closeMutation.isPending || !calibPredicted || !calibOutcome || !calibScore}
              className="flex items-center gap-1.5 px-4 py-2 rounded text-[11px] font-bold transition-colors disabled:opacity-40"
              style={{ background: "#4a9eff22", border: "1px solid #4a9eff55", color: "#4a9eff" }}
            >
              {closeMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
              Record & Close
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Sub-view toggle ────────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-0 shrink-0 px-3"
        style={{ height: "32px", background: "#0c1117", borderBottom: "1px solid #1e2d40" }}
      >
        {(["panel", "chat"] as const).map(v => (
          <button
            key={v}
            onClick={() => setView(v)}
            className="text-[10px] px-3 h-full relative transition-colors"
            style={{ color: view === v ? "#f0f4f8" : "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}
          >
            {v === "panel" ? "Intelligence Panel" : "Intel Chat"}
            {view === v && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: "#4a9eff" }} />
            )}
          </button>
        ))}
      </div>

      {view === "panel" ? (
        /* ───────────────────────────────────────────────────────────────────────
             INTELLIGENCE PANEL — 3-column layout
             Left: Scenarios | Centre: Signals/Metrics | Right: Trip-wires/Markets
        ─────────────────────────────────────────────────────────────────────── */
        <div className="flex-1 overflow-hidden" style={{ minHeight: 0 }}>
          <div className="grid grid-cols-3 gap-0" style={{ height: "100%" }}>

            {/* ─── LEFT COLUMN: What happens next? ───────────────────────────────────────── */}
            <div className="overflow-y-auto space-y-3" style={{ borderRight: "1px solid #1e2d40", height: "100%", padding: "10px 12px" }}>

              <p style={{ fontFamily: "'Syne', sans-serif", fontSize: "9px", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", color: "#3d5269", marginBottom: "10px" }}>WHAT HAPPENS NEXT?</p>

              {/* Scenario blocks */}
              {scenarios.map(s => {
                const col = scenarioColor(s.id);
                return (
                  <div key={s.id} className="rounded" style={{ border: `1px solid ${col}33`, background: `${col}08`, marginBottom: "16px", paddingBottom: "0", borderBottom: `0.5px solid #1e2d40` }}>
                    {/* Header: probability dominant top-right, letter+name below */}
                    <div className="px-2 pt-2 pb-0">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-bold shrink-0" style={{ color: col }}>{s.id}</span>
                          <span className="text-[10px] font-semibold leading-tight" style={{ color: col }}>{s.name}</span>
                        </div>
                        {/* 28px JetBrains Mono probability — dominant per spec */}
                        <span className="scenario-probability" style={{ color: col }}>{s.probability}%</span>
                      </div>
                    </div>
                    {/* Probability range + bar */}
                    <div className="px-2 pb-1">
                      <span className="text-[9px]" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>
                        Range: {s.probability_range_low}–{s.probability_range_high}%
                      </span>
                    </div>
                    <div className="px-2 pb-1.5">
                      <div className="w-full rounded-full" style={{ height: "3px", background: "#1e2d40" }}>
                        <div className="rounded-full h-full" style={{ width: `${s.probability}%`, background: col }} />
                      </div>
                    </div>
                    {/* Driver text */}
                    <div className="px-2 pb-1.5">
                      <p className="text-[9px] leading-snug" style={{ color: "#c8d6e5" }}>{s.driver}</p>
                    </div>
                    {/* Market implication — 3-column rows: asset | arrow | outcome */}
                    {(() => {
                      // Parse: split on " · ", "; ", or ", " — whichever is present
                      const raw = s.market_implication ?? "";
                      const sep = raw.includes(" · ") ? " · " : raw.includes("; ") ? "; " : ", ";
                      const items = raw.split(sep).map(x => x.trim()).filter(Boolean);
                      return (
                        <div className="mx-2 mb-2 rounded" style={{ borderLeft: `2px solid ${col}`, background: "#07090d" }}>
                          {items.map((item, idx) => {
                            // Split item into asset name + outcome at first verb/keyword boundary
                            // Pattern: "European energy prices stabilise" → asset="European energy prices" outcome="stabilise"
                            // Pattern: "Russian rouble weakens" → asset="Russian rouble" outcome="weakens"
                            // Pattern: "Risk-off across all asset classes; gold +8-12%" → treat as single outcome
                            const lc = item.toLowerCase();
                            const isUp = /\bstabilis|\breopens|\boutperform|\bgain|\bstrengthen|\bappreciat|\brises?|\bup\b/.test(lc);
                            const isDown = /\bweaken|\bdeclin|\brisk.?off|\bsell.?off|\bflight|\bfalls?|\bdown\b/.test(lc);
                            const arrow = isUp ? "↑" : isDown ? "↓" : "→";
                            const arrowColor = isUp ? "#34d399" : isDown ? "#f87171" : "#f59e0b";
                            // Split at first verb boundary to get asset vs outcome
                            const verbMatch = item.match(/^(.*?)\s+(stabilise|reopen|weakens?|outperforms?|gains?|strengthens?|appreciat\w*|declin\w*|risk.?off|sell.?off|falls?|rises?|\+\d|\-\d)(.*)$/i);
                            const assetName = verbMatch ? verbMatch[1].trim() : item;
                            const outcome = verbMatch ? (verbMatch[2] + verbMatch[3]).trim() : "";
                            return (
                              <div key={idx} className="grid px-2 py-1.5" style={{ gridTemplateColumns: "1fr 14px 1fr", borderBottom: idx < items.length - 1 ? "0.5px solid #1e2d4066" : "none", gap: "4px", alignItems: "center" }}>
                                <span className="text-[9px] leading-snug" style={{ color: "#c8d6e5", fontFamily: "'JetBrains Mono', monospace" }}>{assetName || item}</span>
                                <span className="text-[11px] font-bold text-center" style={{ color: arrowColor, fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>{arrow}</span>
                                <span className="text-[9px] leading-snug" style={{ color: "#c8d6e5", fontFamily: "'JetBrains Mono', monospace" }}>{outcome}</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}

              {/* Divider */}
              <div style={{ height: "1px", background: "#1e2d40" }} />

              {/* Actor credibility */}
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Who is credible?</p>
                <div className="space-y-1.5">
                  {actorCredibility.map((actor, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <span className="text-[9px] shrink-0" style={{ color: "#c8d6e5", width: "72px", fontFamily: "'JetBrains Mono', monospace" }}>{actor.name}</span>
                      {/* Track with 0.5px hairline tick marks at 25/50/75% */}
                      <div className="flex-1 relative" style={{ height: "4px", background: "#1e2d40", borderRadius: "2px" }}>
                        <div style={{ width: `${actor.credibility}%`, height: "100%", background: actorBarColor(actor.color), borderRadius: "2px" }} />
                        {[25, 50, 75].map(tick => (
                          <div key={tick} style={{ position: "absolute", left: `${tick}%`, top: 0, bottom: 0, width: "0.5px", background: "#3d5269", pointerEvents: "none" }} />
                        ))}
                      </div>
                      <span className="text-[9px] shrink-0" style={{ color: actorBarColor(actor.color), fontFamily: "'JetBrains Mono', monospace", width: "28px", textAlign: "right" }}>{actor.credibility}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div style={{ height: "1px", background: "#1e2d40" }} />

              {/* Assumptions health */}
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Are assumptions holding?</p>
                <div className="space-y-1.5">
                  {assumptions.map((a, i) => {
                    const badge = assumptionBadge(a.status);
                    return (
                      /* Badge LEFT per spec: severity before text so analyst reads severity first */
                      <div key={i} className="flex items-start gap-1.5">
                        <span
                          className="text-[8px] font-bold px-1 py-0.5 rounded shrink-0"
                          style={{ background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`, width: "58px", textAlign: "center", marginTop: "1px" }}
                        >
                          {a.status}
                        </span>
                        <p className="text-[9px] flex-1 leading-snug" style={{ color: "#c8d6e5" }}>{a.text}</p>
                      </div>
                    );
                  })}
                </div>
                {/* FRAGILE warning box */}
                {hasFragile && (
                  <div className="mt-2 px-2 py-1.5 rounded" style={{ background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.3)" }}>
                    <p className="text-[9px] leading-snug" style={{ color: "#f87171" }}>
                      If any fragile assumption resolves adversely — Scenario C rises to 65–75%.
                    </p>
                  </div>
                )}
              </div>

              {/* Divider */}
              <div style={{ height: "1px", background: "#1e2d40" }} />

              {/* Alternate branches */}
              {alternateBranches.length > 0 && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Alternate branches</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {alternateBranches.map((branch, i) => (
                      <div key={i} className="rounded p-2" style={{ background: "#0c1117", border: "1px solid #1e2d40" }}>
                        <p className="text-[8px] font-bold mb-0.5" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>{branch.label}</p>
                        <p className="text-[9px] font-semibold leading-snug mb-1.5" style={{ color: "#c8d6e5" }}>{branch.title}</p>
                        <div className="flex gap-1.5">
                          {Object.entries(branch.probabilities).map(([letter, pct]) => (
                            <span key={letter} className="text-[9px] font-bold" style={{ color: scenarioColor(letter), fontFamily: "'JetBrains Mono', monospace" }}>
                              {letter}:{pct}%
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>{/* end LEFT column */}

            {/* ─── CENTRE COLUMN: What does the signal layer show? ────────────────────── */}
            <div className="overflow-y-auto space-y-3" style={{ borderRight: "1px solid #1e2d40", height: "100%", padding: "10px 12px" }}>

              <p style={{ fontFamily: "'Syne', sans-serif", fontSize: "9px", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", color: "#3d5269", marginBottom: "10px" }}>WHAT DOES THE SIGNAL LAYER SHOW?</p>

              {/* 4 metric cards in 2x2 grid */}
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: "Base Scenario",   value: baseScenario ? `${baseScenario.probability}%` : "—", color: "#60a5fa" },
                  { label: "Window (days)",    value: `${windowDays}d`,                                   color: "#f59e0b" },
                  { label: "Pro-narrative",    value: `${sourceBias.pro_narrative}%`,                    color: "#f59e0b" },
                  { label: "Fragile assumpt.", value: `${fragileCount}`,                                  color: fragileCount > 0 ? "#f87171" : "#34d399" },
                ].map((card, i) => (
                  <div key={i} className="rounded p-2" style={{ background: "#0c1117", border: "1px solid #1e2d40" }}>
                    <p className="text-[8px] uppercase tracking-wider mb-1" style={{ color: "#7a95b0" }}>{card.label}</p>
                    <p className="text-[16px] font-bold" style={{ color: card.color, fontFamily: "'JetBrains Mono', monospace" }}>{card.value}</p>
                  </div>
                ))}
              </div>

              {/* Signal volume bar chart */}
              {signalVolume.length > 0 && (
                <div className="rounded p-2" style={{ background: "#0c1117", border: "1px solid #1e2d40" }}>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Signal Volume 48h</p>
                  <SignalVolumeChart volumes={signalVolume} />
                </div>
              )}

              {/* Signal intelligence list — max 6 */}
              <div>
                <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Signal intelligence</p>
                <div className="space-y-1.5">
                  {signals.map((sig, i) => {
                    /* weight_label micro-pill in semantic colour */
                    const wColor = sig.weight === "HIGH" ? "#34d399" : sig.weight === "LOW" ? "#f87171" : "#f59e0b";
                    return (
                      <div key={i} className="flex items-start gap-1.5">
                        <div className="w-2 h-2 rounded-full shrink-0 mt-0.5" style={{ background: signalDotColor(sig.dot_color) }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-[9px] leading-snug" style={{ color: "#c8d6e5" }}>{sig.text}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-[8px]" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>{sig.tag} · {sig.source}</span>
                            {/* Weight micro-pill */}
                            <span className="text-[7px] font-bold px-1 py-0 rounded" style={{ background: `${wColor}22`, color: wColor, border: `1px solid ${wColor}44`, fontFamily: "'JetBrains Mono', monospace" }}>
                              {sig.weight_label}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Source bias bar — amber warning state when pro-narrative >= 60% */}
              <div className="rounded p-2" style={{
                background: sourceBias.pro_narrative >= 60 ? "rgba(245,158,11,0.06)" : "#0c1117",
                border: sourceBias.pro_narrative >= 60 ? "1px solid rgba(245,158,11,0.4)" : "1px solid #1e2d40",
                borderLeft: sourceBias.pro_narrative >= 60 ? "3px solid #f59e0b" : "1px solid #1e2d40",
              }}>
                <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Source bias</p>
                <SourceBiasBar
                  pro={sourceBias.pro_narrative}
                  neutral={sourceBias.neutral}
                  anti={sourceBias.anti_narrative}
                />
              </div>

            </div>{/* end CENTRE column */}

            {/* ─── RIGHT COLUMN: What should I do? ───────────────────────────────────────── */}
            <div className="overflow-y-auto p-2 space-y-3" style={{ height: "100%" }}>

              <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>What should I do?</p>

              {/* Trip-wire cards */}
              <div className="space-y-2">
                {tripwires.map((tw, i) => {
                  const style = tripwireStyle(tw.severity);
                  return (
                    <div key={i} className="rounded" style={{ borderLeft: `3px solid ${style.border}`, background: style.bg, border: `1px solid ${style.border}44`, overflow: "hidden" }}>
                      {/* Severity + title */}
                      <div className="px-2 pt-2 pb-1.5">
                        <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: style.text, fontFamily: "'JetBrains Mono', monospace" }}>{normaliseSeverity(tw.severity)}</span>
                        <p className="text-[10px] font-semibold mt-0.5" style={{ color: style.text }}>{tw.title}</p>
                      </div>
                      {/* Condition zone — 0.5px top divider */}
                      <div className="px-2 py-1.5" style={{ borderTop: "0.5px solid #1e2d40" }}>
                        <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Condition</span>
                        <p className="text-[9px] leading-snug mt-0.5" style={{ color: "#c8d6e5" }}>{tw.condition}</p>
                      </div>
                      {/* If triggered zone — 0.5px top divider */}
                      <div className="px-2 py-1.5" style={{ borderTop: "0.5px solid #1e2d40" }}>
                        <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>If Triggered</span>
                        <p className="text-[9px] leading-snug mt-0.5" style={{ color: "#c8d6e5", fontFamily: "'JetBrains Mono', monospace" }}>{tw.probability_update}</p>
                      </div>
                      {/* Action zone — 0.5px top divider, bolder label */}
                      <div className="px-2 py-1.5" style={{ borderTop: "0.5px solid #1e2d40", background: "rgba(255,255,255,0.02)" }}>
                        <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: style.text, fontFamily: "'JetBrains Mono', monospace" }}>Action</span>
                        <p className="text-[9px] leading-snug mt-0.5 font-medium" style={{ color: "#f0f4f8" }}>{tw.analyst_action}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Market movements — Scenario B and C */}
              {["B", "C"].map(letter => {
                const moves = marketMovements[letter];
                if (!moves || moves.length === 0) return null;
                const scenario = scenarios.find(s => s.id === letter);
                const col = scenarioColor(letter);
                return (
                  <div key={letter}>
                    <p className="text-[9px] font-bold uppercase tracking-widest mb-1.5" style={{ color: col, fontFamily: "'JetBrains Mono', monospace" }}>
                      If Scenario {letter} ({scenario?.probability ?? "?"}%)
                    </p>
                    <div className="rounded overflow-hidden" style={{ border: `1px solid ${col}33` }}>
                      {moves.map((mv, i) => (
                        <div key={i} className="flex items-center gap-1.5 px-2 py-1.5" style={{ background: i % 2 === 0 ? "#0c1117" : "#0a0e14", borderBottom: i < moves.length - 1 ? "1px solid #1e2d40" : "none" }}>
                          <span className="text-[9px] flex-1" style={{ color: "#c8d6e5" }}>{mv.asset}</span>
                          <span className="text-[9px] font-bold shrink-0" style={{ color: mv.direction === "up" ? "#34d399" : mv.direction === "down" ? "#f87171" : "#f59e0b", fontFamily: "'JetBrains Mono', monospace" }}>
                            {mv.direction === "up" ? "\u2191" : mv.direction === "down" ? "\u2193" : "\u2192"} {mv.target}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Analyst actions */}
              {analystActions.length > 0 && (
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-widest mb-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Analyst actions</p>
                  <div className="space-y-1.5">
                    {analystActions.map((action, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <span className="text-[9px] font-bold shrink-0 mt-0.5" style={{ color: "#4a9eff", fontFamily: "'JetBrains Mono', monospace", width: "12px" }}>{i + 1}.</span>
                        <p className="text-[9px] leading-snug" style={{ color: "#c8d6e5" }}>{action}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>{/* end RIGHT column */}

          </div>{/* end 3-col grid */}
        </div>
      ) : (
        /* ───────────────────────────────────────────────────────────────────────
             INTEL CHAT sub-view — live STRATEGOS AI pipeline
        ─────────────────────────────────────────────────────────────────────── */
        <div className="flex flex-col flex-1 overflow-hidden">

          {/* Context strip — 28px dark mono */}
          <div
            className="flex items-center gap-2 px-3 shrink-0"
            style={{ height: "28px", background: "#0a0e14", borderBottom: "1px solid #1e2d40" }}
          >
            <Target className="w-2.5 h-2.5 shrink-0" style={{ color: "#4a9eff" }} />
            <span className="text-[9px] truncate" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>
              Context: {p.topic ?? analysis?.topic ?? "No active analysis"} · STRATEGOS AI active
            </span>
          </div>

          {/* Message area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3" style={{ minHeight: 0 }}>

            {chatMessages.length === 0 && (
              <div className="flex flex-col items-start gap-2 pt-2">
                <div className="rounded-lg px-3 py-2.5 max-w-[90%]" style={{ background: "#0c1117", border: "1px solid #1e2d40" }}>
                  <p className="text-[9px] font-bold mb-1" style={{ color: "#4a9eff", fontFamily: "'JetBrains Mono', monospace" }}>STRATEGOS</p>
                  <p className="text-[10px] leading-snug" style={{ color: "#c8d6e5" }}>
                    Analysis loaded: <span style={{ color: "#f0f4f8", fontWeight: 600 }}>{p.topic ?? "No active analysis"}</span>.
                    {baseScenario ? ` Base case: ${baseScenario.name} at ${baseScenario.probability}%.` : ""}
                    {" "}Ask me about scenarios, signals, or trip-wires.
                  </p>
                </div>
              </div>
            )}

            {chatMessages.map((msg, i) => (
              <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                {msg.role === "assistant" ? (
                  <div className="rounded-lg px-3 py-2.5 max-w-[90%]" style={{ background: "#0c1117", border: "1px solid #1e2d40" }}>
                    <p className="text-[9px] font-bold mb-1" style={{ color: "#4a9eff", fontFamily: "'JetBrains Mono', monospace" }}>STRATEGOS</p>
                    <p className="text-[10px] leading-relaxed" style={{ color: "#c8d6e5" }}>{msg.text}</p>
                  </div>
                ) : (
                  <div
                    className="max-w-[85%] rounded-lg px-3 py-2 text-[10px] leading-relaxed"
                    style={{ background: "#1a2a3a", border: "1px solid #4a9eff44", color: "#c8d6e5" }}
                  >
                    {msg.text}
                  </div>
                )}
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg" style={{ background: "#0c1117", border: "1px solid #1e2d40" }}>
                  <Loader2 className="w-3 h-3 animate-spin" style={{ color: "#4a9eff" }} />
                  <span className="text-[9px]" style={{ color: "#7a95b0" }}>Analysing...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick-chips — 3 chips from trip-wire titles */}
          <div className="flex gap-1.5 px-3 py-2 shrink-0 overflow-x-auto" style={{ borderTop: "1px solid #1e2d40", background: "#0a0e14" }}>
            {QUICK_CHIPS.map((chip, i) => (
              <button
                key={i}
                onClick={() => { setChatInput(chip); }}
                className="text-[9px] px-2 py-1 rounded shrink-0 transition-colors hover:border-[#4a9eff88]"
                style={{ background: "#0c1117", border: "1px solid #1e2d40", color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input — 44px height, send on Enter */}
          <div
            className="flex items-center gap-2 px-3 shrink-0"
            style={{ height: "44px", borderTop: "1px solid #1e2d40", background: "#0c1117" }}
          >
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendChat(); } }}
              placeholder="Ask STRATEGOS about the active analysis…"
              className="flex-1 bg-transparent text-[11px] outline-none"
              style={{ color: "#f0f4f8", fontFamily: "'JetBrains Mono', monospace" }}
            />
            <button
              onClick={() => void sendChat()}
              disabled={!chatInput.trim() || chatLoading}
              className="p-1.5 rounded transition-colors disabled:opacity-40"
              style={{ color: "#4a9eff" }}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      )}
    </div>
  );
}

// ─── Social Signals Panel ─────────────────────────────────────────────────────
type XAccountWithStance = { id: number; username: string; displayName: string | null; position: number; stance: "neutral" | "institutional" | "pro-narrative" | "official"; isActive: boolean; createdAt: Date; updatedAt: Date };
type TweetWithFlag = { id: number; tweetId: string; username: string; displayName?: string | null; profileImageUrl?: string | null; text: string; createdAt: Date | string; likeCount: number; retweetCount: number; replyCount: number; impressionCount: number; mediaUrl?: string | null; tweetUrl: string; fetchedAt: Date | string; isFlagged?: boolean; sourceTier?: string };

function SocialSignalsPanel({
  activeXAccounts, tweets, tweetsLoading, xLoading,
}: {
  activeXAccounts: XAccountWithStance[];
  tweets: TweetWithFlag[];
  tweetsLoading: boolean;
  xLoading: boolean;
}) {
  const [highSignalOnly, setHighSignalOnly] = useState(false);
  const flagMutation = trpc.tweetFlags.setFlag.useMutation();
  const utils = trpc.useUtils();

  const filteredTweets = highSignalOnly ? tweets.filter(t => t.isFlagged) : tweets;

  return (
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
      {/* Filter bar */}
      <div
        className="flex items-center gap-1 px-3 shrink-0"
        style={{ height: "30px", background: "oklch(0.095 0.009 260)", borderBottom: "1px solid oklch(0.18 0.012 260)" }}
      >
        <button
          onClick={() => setHighSignalOnly(false)}
          className={cn(
            "text-[10px] px-2 py-0.5 rounded transition-colors",
            !highSignalOnly ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
          style={{
            background: !highSignalOnly ? "oklch(0.65 0.18 250 / 0.15)" : "transparent",
            border: `1px solid ${!highSignalOnly ? "oklch(0.65 0.18 250 / 0.4)" : "oklch(0.20 0.015 260)"}`,
          }}
        >
          All
        </button>
        <button
          onClick={() => setHighSignalOnly(true)}
          className={cn(
            "flex items-center gap-1 text-[10px] px-2 py-0.5 rounded transition-colors",
            highSignalOnly ? "text-amber-400" : "text-muted-foreground hover:text-foreground"
          )}
          style={{
            background: highSignalOnly ? "oklch(0.55 0.18 50 / 0.2)" : "transparent",
            border: `1px solid ${highSignalOnly ? "#f59e0b60" : "oklch(0.20 0.015 260)"}`,
          }}
        >
          <Zap className="w-2.5 h-2.5" />
          High Signal
          {tweets.filter(t => t.isFlagged).length > 0 && (
            <span className="text-[9px] px-1 rounded-full font-bold"
              style={{ background: "oklch(0.55 0.18 50 / 0.3)", color: "#f59e0b" }}>
              {tweets.filter(t => t.isFlagged).length}
            </span>
          )}
        </button>
      </div>
      <div className="flex-1 overflow-hidden" style={{ minHeight: 0 }}>
        {xLoading ? (
          <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs">Loading feeds...</span>
          </div>
        ) : activeXAccounts.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">No X accounts configured.</div>
        ) : (
          <div className="feed-container">
            {activeXAccounts.map((account) => (
              <div key={account.id} className="feed-column">
                <XTimelineCard
                  account={account}
                  tweets={filteredTweets}
                  isLoading={tweetsLoading}
                  stancePill={<StancePill stance={account.stance ?? "unknown"} />}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Analytics Bottom-Right Panel ───────────────────────────────────────
// Renders market_movements (B/C scenarios) + analyst_actions from the first active analysis.
// Fills the empty space below the Conflict Map on the Analytics tab.
function AnalyticsBottomRight() {
  const { data: allAnalyses } = trpc.intelligence.listActive.useQuery();
  const analysisId = allAnalyses?.[0]?.id ?? null;
  const { data: analysis } = trpc.intelligence.getById.useQuery(
    { id: analysisId! },
    { enabled: analysisId !== null }
  );
  type Payload = {
    market_movements?: Record<string, Array<{ asset: string; direction: string; target: string; note: string }>>;
    analyst_actions?: string[];
  };
  const p: Payload = (analysis?.payload as Payload) ?? {};
  const marketMovements = p.market_movements ?? {};
  const analystActions = (p.analyst_actions ?? []).slice(0, 6);
  const hasContent = Object.keys(marketMovements).length > 0 || analystActions.length > 0;

  if (!hasContent) return null;

  return (
    <div className="flex-1 overflow-y-auto flex flex-col" style={{ minHeight: 0, borderTop: "1px solid #1e2d40" }}>
      <PanelHeader
        icon={<TrendingUp className="w-3.5 h-3.5" />}
        label="Analyst Actions"
        badge={
          <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: "oklch(0.40 0.02 260)" }}>STRATEGOS</span>
        }
      />
      <div className="flex-1 overflow-y-auto p-3 space-y-3" style={{ minHeight: 0 }}>
        {/* Market movements per scenario */}
        {["B", "C"].map(letter => {
          const moves = marketMovements[letter];
          if (!moves || moves.length === 0) return null;
          const scenario = (analysis?.payload as { scenarios?: Array<{ id: string; name: string; probability: number }> })?.scenarios?.find(s => s.id === letter);
          return (
            <div key={letter}>
              <p className="text-[9px] font-bold uppercase tracking-widest mb-1.5" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>
                If Scenario {letter}{scenario ? ` — ${scenario.name} (${scenario.probability}%)` : ""}
              </p>
              <div className="rounded overflow-hidden" style={{ border: "1px solid #1e2d40" }}>
                {moves.map((mv, i) => (
                  <div key={i} className="flex items-center gap-1.5 px-2 py-1.5" style={{ background: i % 2 === 0 ? "#0c1117" : "#0a0e14", borderBottom: i < moves.length - 1 ? "1px solid #1e2d40" : "none" }}>
                    <span className="text-[9px] flex-1" style={{ color: "#c8d6e5", fontFamily: "'JetBrains Mono', monospace" }}>{mv.asset}</span>
                    <span className="text-[10px] font-bold shrink-0" style={{ color: mv.direction === "up" ? "#34d399" : mv.direction === "down" ? "#f87171" : "#f59e0b", fontFamily: "'JetBrains Mono', monospace" }}>
                      {mv.direction === "up" ? "↑" : mv.direction === "down" ? "↓" : "→"} {mv.target}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {/* Analyst actions */}
        {analystActions.length > 0 && (
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest mb-1.5" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>Analyst actions</p>
            <div className="space-y-1.5">
              {analystActions.map((action, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <span className="text-[9px] font-bold shrink-0 mt-0.5" style={{ color: "#4a9eff", fontFamily: "'JetBrains Mono', monospace", width: "12px" }}>{i + 1}.</span>
                  <p className="text-[9px] leading-snug" style={{ color: "#c8d6e5" }}>{action}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Home component ───────────────────────────────────────────────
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
  const { user } = useAuth();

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
  // statusBar(36) + navBar(44) + marketStrip(32) = 112px chrome
  const CHROME_H = 112;
  // Hide Markets on Analytics tab — full-height Intelligence Panel needs the space

  return (
    <div className="flex flex-col" style={{ height: "100dvh", background: "oklch(0.08 0.008 260)", overflow: "hidden" }}>

      {/* ── 1. Status Bar (36px) ─────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-3 px-3 shrink-0"
        style={{ height: "36px", background: "oklch(0.055 0.005 260)", borderBottom: "1px solid oklch(0.14 0.012 260)" }}
      >
        {/* Market price ticker — fills most of the bar */}
        <div className="flex-1 overflow-hidden">
          <MarketPriceTicker />
        </div>
        {/* Conflict event count — always show placeholder, number when available */}
        <div className="w-px mx-1 shrink-0" style={{ height: "14px", background: "#1e2d40" }} />
        <div className="flex items-center gap-1 shrink-0">
          {conflictEventCount > 0 ? (
            <span className="w-1 h-1 rounded-full shrink-0" style={{ background: "#ff3b30", boxShadow: "0 0 3px #ff3b30" }} />
          ) : null}
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", color: "#3d5269", textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {conflictEventCount > 0
              ? <><span style={{ color: "#ff3b30", fontWeight: 700, fontSize: "11px" }}>{conflictEventCount}</span>{" CONFLICT EVENTS · ACLED"}</>
              : "— CONFLICT EVENTS · ACLED"
            }
          </span>
        </div>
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
            <h1 className="text-xs font-bold tracking-widest uppercase leading-tight" style={{ fontFamily: "'Syne', sans-serif", color: "oklch(0.92 0.02 260)" }}>Sentinel</h1>
            <p className="text-[9px] leading-tight" style={{ color: "oklch(0.40 0.02 260)", fontFamily: "'JetBrains Mono', monospace" }}>LIVE INTELLIGENCE</p>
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
              className={leftPanel === tab.id ? "tab-active" : "tab-inactive"}
              style={{
                background: "transparent",
                fontFamily: "'Syne', sans-serif",
                outline: "none",
                padding: "0 12px",
                fontSize: "12px",
                textTransform: "uppercase" as const,
                letterSpacing: "0.1em",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                height: "100%",
                cursor: "pointer",
              }}
            >
              <span style={{ color: leftPanel === tab.id ? "#4a9eff" : "#7a95b0" }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* User avatar + preferences */}
        {user && (
          <div className="flex items-center gap-1 px-2 border-r shrink-0" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
            <Link href="/preferences">
              <button
                className="flex items-center gap-1.5 px-2 py-1 rounded transition-colors hover:bg-white/5"
                title="Newsletter Preferences"
              >
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                  style={{ background: "oklch(0.55 0.18 250)" }}
                >
                  {(user.name ?? user.email ?? "U")[0].toUpperCase()}
                </div>
                <span className="text-[10px] text-muted-foreground hidden sm:block">{user.name ?? user.email}</span>
              </button>
            </Link>
          </div>
        )}

        {/* STRATEGOS Active badge */}
        <StrategosActiveBadge />

        {/* Right panel tabs */}
        <div className="flex items-stretch h-full ml-auto border-l shrink-0" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
          {[
            { id: false, label: "Overview",  icon: <MapIcon className="w-3 h-3" /> },
            { id: true,  label: "Map Focus", icon: <Maximize2 className="w-3 h-3" /> },
          ].map(tab => (
            <button
              key={String(tab.id)}
              onClick={() => setMapExpanded(tab.id)}
              className={mapExpanded === tab.id ? "tab-active" : "tab-inactive"}
              style={{
                background: "transparent",
                fontFamily: "'Syne', sans-serif",
                outline: "none",
                padding: "0 12px",
                fontSize: "12px",
                textTransform: "uppercase" as const,
                letterSpacing: "0.1em",
                transition: "all 0.15s",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                height: "100%",
                cursor: "pointer",
              }}
            >
              <span style={{ color: mapExpanded === tab.id ? "#4a9eff" : "#7a95b0" }}>{tab.icon}</span>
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
              <NewsHeadlineFeed onGoToAnalytics={() => setLeftPanel("analytics")} />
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
              {/* Active analysis strip */}
              <div
                className="flex items-center gap-2 px-3 shrink-0 overflow-hidden"
                style={{ height: "28px", background: "oklch(0.065 0.006 260)", borderBottom: "1px solid oklch(0.18 0.012 260)" }}
              >
                <span style={{ display: "inline-block", width: "6px", height: "6px", minWidth: "6px", minHeight: "6px", borderRadius: "50%", backgroundColor: "#4a9eff", flexShrink: 0 }} />
                <span className="text-[10px] font-mono text-muted-foreground truncate flex-1">
                  Active analysis: US\u2013Iran Ceasefire &nbsp;&middot;&nbsp; Key channels: Al Arabiya, Iran International
                </span>
                <button
                  onClick={() => setLeftPanel("analytics")}
                  className="flex items-center gap-0.5 text-[9px] shrink-0 transition-colors"
                  style={{ color: "oklch(0.65 0.18 250)" }}
                >
                  View <ChevronRight className="w-2.5 h-2.5" />
                </button>
              </div>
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
            <SocialSignalsPanel
              activeXAccounts={activeXAccounts}
              tweets={tweets ?? []}
              tweetsLoading={tweetsLoading}
              xLoading={xLoading}
            />
          ) : (
            /* ANALYTICS — Intelligence Panel */
            <IntelligencePanel />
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

          {/* Analytics bottom-right: market movements + analyst actions (replaces Markets on Analytics tab) */}
          {!mapExpanded && leftPanel === "analytics" && (
            <AnalyticsBottomRight />
          )}
          {/* Markets — hidden on Analytics tab; shown on all other tabs */}
          {!mapExpanded && leftPanel !== "analytics" && (
            <div className="flex-1 overflow-hidden flex flex-col" style={{ minHeight: 0 }}>
              <PanelHeader
                icon={<TrendingUp className="w-3.5 h-3.5" />}
                label="Markets"
                badge={
                  <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: "oklch(0.40 0.02 260)" }}>MARKETS</span>
                }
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
                                minWidth: "88px",
                              }}
                            >
                              <div className="flex items-center gap-1.5 w-full">
                                <span
                                  className="text-[10px] font-bold uppercase tracking-widest truncate"
                                  style={{ color: isSelected ? "oklch(0.85 0.05 260)" : "oklch(0.45 0.02 260)", fontFamily: "'JetBrains Mono', monospace" }}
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
                                <span className="text-[13px] font-bold leading-tight mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace", color: "oklch(0.92 0.02 260)" }}>{price}</span>
                              )}
                              {pct && (
                                <span className="text-[10px] font-mono leading-tight" style={{ color: dirColor }}>{pct}</span>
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
