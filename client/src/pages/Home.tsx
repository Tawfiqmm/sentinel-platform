import { trpc } from "@/lib/trpc";
import { useState, useRef, useEffect, useCallback } from "react";
import ChannelCard from "@/components/ChannelCard";
import MarketCard from "@/components/MarketCard";
import XTimelineCard from "@/components/XTimelineCard";
import ConflictMap, { ConflictEvent, EVENT_COLORS, getEventColor } from "@/components/ConflictMap";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import {
  Settings, Tv2, Loader2, VolumeX, TrendingUp,
  Map as MapIcon, X as XIcon, ExternalLink, AlertTriangle,
  Activity, Radio, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import XLogo from "@/components/XLogo";
import { cn } from "@/lib/utils";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";

// ─── Types ────────────────────────────────────────────────────────────────────
type TabId = "news" | "map" | "markets" | "social";

// ─── Card shell — unified spec for all content cards ─────────────────────────
export function CardShell({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={cn("rounded-xl overflow-hidden border flex flex-col", className)}
      style={{
        borderColor: "oklch(0.22 0.015 260)",
        background: "oklch(0.09 0.008 260)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ─── Card header — unified 36px header for all cards ─────────────────────────
export function CardHeader({
  icon,
  label,
  badge,
  actions,
}: {
  icon: React.ReactNode;
  label: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div
      className="flex items-center gap-2 px-3 shrink-0"
      style={{
        height: "36px",
        background: "oklch(0.11 0.01 260)",
        borderBottom: "1px solid oklch(0.20 0.015 260)",
      }}
    >
      <div className="w-4 h-4 flex items-center justify-center shrink-0">{icon}</div>
      <span className="text-[11px] font-bold uppercase tracking-widest text-foreground truncate flex-1">{label}</span>
      {badge}
      {actions && <div className="flex items-center gap-1 ml-auto shrink-0">{actions}</div>}
    </div>
  );
}

// ─── Event Detail Sidebar ─────────────────────────────────────────────────────
function EventDetailSidebar({
  event,
  open,
  onClose,
}: {
  event: ConflictEvent | null;
  open: boolean;
  onClose: () => void;
}) {
  const color = event ? getEventColor(event.eventType) : null;

  return (
    <Sheet open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <SheetContent
        side="right"
        className="w-[340px] sm:max-w-[340px] p-0 flex flex-col overflow-hidden"
        style={{
          background: "oklch(0.09 0.008 260)",
          borderLeft: "1px solid oklch(0.22 0.015 260)",
        }}
      >
        {/* Header */}
        <SheetHeader className="px-4 py-3 shrink-0"
          style={{ borderBottom: "1px solid oklch(0.20 0.015 260)", background: "oklch(0.11 0.01 260)" }}>
          <div className="flex items-center gap-2">
            {color && (
              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color.fill }} />
            )}
            <SheetTitle className="text-sm font-bold text-foreground">
              {color?.label ?? "Event Detail"}
            </SheetTitle>
          </div>
        </SheetHeader>

        {/* Body */}
        {event ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Location */}
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Location</p>
              <p className="text-sm font-semibold text-foreground">{event.location}</p>
              <p className="text-xs text-muted-foreground">{event.country}</p>
            </div>

            {/* Date */}
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Date</p>
              <p className="text-sm text-foreground">{event.date}</p>
            </div>

            {/* Event type */}
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Event Type</p>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color?.fill }} />
                <p className="text-sm text-foreground">{event.eventType}</p>
              </div>
              {event.subEventType && (
                <p className="text-xs text-muted-foreground mt-0.5 pl-4">{event.subEventType}</p>
              )}
            </div>

            {/* Actor */}
            {event.actor1 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Actor</p>
                <p className="text-sm text-foreground">{event.actor1}</p>
              </div>
            )}

            {/* Fatalities */}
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

            {/* Notes */}
            {event.notes && (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Notes</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{event.notes}</p>
              </div>
            )}

            {/* Coordinates */}
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Coordinates</p>
              <p className="text-xs font-mono text-muted-foreground">
                {event.lat.toFixed(4)}, {event.lng.toFixed(4)}
              </p>
              <a
                href={`https://www.google.com/maps?q=${event.lat},${event.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] mt-1"
                style={{ color: "oklch(0.65 0.18 250)" }}
              >
                <ExternalLink className="w-3 h-3" />
                Open in Google Maps
              </a>
            </div>

            {/* Source */}
            <div className="pt-2 border-t" style={{ borderColor: "oklch(0.20 0.015 260)" }}>
              <p className="text-[10px] text-muted-foreground">
                Source: <span className="text-foreground">ACLED</span> · Event ID: <span className="font-mono">{event.id}</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs">
            No event selected
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Main Home component ──────────────────────────────────────────────────────
export default function Home() {
  const { data: channels, isLoading: channelsLoading } = trpc.channels.list.useQuery();
  const { data: marketStreams, isLoading: marketsLoading } = trpc.marketStreams.list.useQuery();
  const { data: xAccounts, isLoading: xLoading } = trpc.xAccounts.list.useQuery();
  const { data: tweets, isLoading: tweetsLoading } = trpc.tweets.list.useQuery(
    undefined,
    { refetchInterval: 5 * 60 * 1000 }
  );
  const { user } = useAuth();

  const [soloChannelId, setSoloChannelId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("news");
  const [selectedEvent, setSelectedEvent] = useState<ConflictEvent | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [conflictEventCount, setConflictEventCount] = useState(0);
  const [conflictLastUpdated, setConflictLastUpdated] = useState<Date | null>(null);

  // Section refs for scroll-to-tab
  const newsRef = useRef<HTMLElement>(null);
  const mapRef = useRef<HTMLElement>(null);
  const marketsRef = useRef<HTMLElement>(null);
  const socialRef = useRef<HTMLElement>(null);
  // Guard: prevents scroll-spy from firing while we are programmatically scrolling
  const scrollingProgrammatically = useRef(false);

  const activeChannels = channels ?? [];
  const activeMarkets = marketStreams ?? [];
  const activeXAccounts = xAccounts ?? [];
  const tvCharts = activeMarkets.filter(m => m.type === "tradingview");
  const ytStreams = activeMarkets.filter(m => m.type === "youtube");

  // Scroll to section when tab changes (guard against triggering scroll-spy)
  useEffect(() => {
    const refs: Record<TabId, React.RefObject<HTMLElement | null>> = {
      news: newsRef,
      map: mapRef,
      markets: marketsRef,
      social: socialRef,
    };
    const el = refs[activeTab]?.current;
    if (!el) return;
    scrollingProgrammatically.current = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    // Clear the guard after the smooth scroll animation completes (~600ms)
    const timer = setTimeout(() => { scrollingProgrammatically.current = false; }, 700);
    return () => clearTimeout(timer);
  }, [activeTab]);

  // Track active tab on scroll (ignored during programmatic scrolls)
  useEffect(() => {
    const sections: { id: TabId; ref: React.RefObject<HTMLElement | null> }[] = [
      { id: "news", ref: newsRef },
      { id: "map", ref: mapRef },
      { id: "markets", ref: marketsRef },
      { id: "social", ref: socialRef },
    ];
    const observer = new IntersectionObserver(
      entries => {
        if (scrollingProgrammatically.current) return;
        const visible = entries.filter(e => e.isIntersecting);
        if (visible.length > 0) {
          const top = visible.reduce((a, b) =>
            a.boundingClientRect.top < b.boundingClientRect.top ? a : b
          );
          const found = sections.find(s => s.ref.current === top.target);
          if (found) setActiveTab(found.id);
        }
      },
      { threshold: 0.3 }
    );
    sections.forEach(s => { if (s.ref.current) observer.observe(s.ref.current); });
    return () => observer.disconnect();
  }, []);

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

  const tabs: { id: TabId; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: "news",
      label: "Live News",
      icon: <Tv2 className="w-3.5 h-3.5" />,
      count: activeChannels.filter(c => c.isActive).length,
    },
    {
      id: "map",
      label: "Conflict Map",
      icon: <MapIcon className="w-3.5 h-3.5" />,
      count: conflictEventCount || undefined,
    },
    {
      id: "markets",
      label: "Markets",
      icon: <TrendingUp className="w-3.5 h-3.5" />,
      count: activeMarkets.filter(m => m.isActive).length,
    },
    {
      id: "social",
      label: "Social",
      icon: <XLogo className="w-3.5 h-3.5" />,
      count: activeXAccounts.filter(a => a.isActive).length,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.008 260)" }}>

      {/* ── 1. Global Status Bar ─────────────────────────────────────────────── */}
      <div
        className="flex items-center gap-4 px-4 shrink-0"
        style={{
          height: "28px",
          background: "oklch(0.07 0.006 260)",
          borderBottom: "1px solid oklch(0.15 0.012 260)",
        }}
      >
        {/* Live indicator */}
        <div className="flex items-center gap-1.5">
          <Radio className="w-2.5 h-2.5" style={{ color: "#ff3b30" }} />
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#ff3b30" }}>Live</span>
        </div>

        <div className="w-px h-3" style={{ background: "oklch(0.20 0.015 260)" }} />

        {/* Channel count */}
        <div className="flex items-center gap-1">
          <Tv2 className="w-2.5 h-2.5 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">
            <span className="text-foreground font-medium">{activeChannels.filter(c => c.isActive).length}</span> channels
          </span>
        </div>

        {/* Conflict events */}
        {conflictEventCount > 0 && (
          <>
            <div className="w-px h-3" style={{ background: "oklch(0.20 0.015 260)" }} />
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ background: "#ff3b30" }} />
              <span className="text-[10px] text-muted-foreground">
                <span className="text-foreground font-medium">{conflictEventCount}</span> conflict events
              </span>
            </div>
          </>
        )}

        {/* Market status */}
        <div className="w-px h-3" style={{ background: "oklch(0.20 0.015 260)" }} />
        <div className="flex items-center gap-1">
          <Activity className="w-2.5 h-2.5 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">
            <span className="text-foreground font-medium">{activeMarkets.filter(m => m.isActive).length}</span> markets
          </span>
        </div>

        {/* Last refresh */}
        {conflictLastUpdated && (
          <>
            <div className="w-px h-3" style={{ background: "oklch(0.20 0.015 260)" }} />
            <div className="flex items-center gap-1">
              <Clock className="w-2.5 h-2.5 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">
                Map updated {conflictLastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          </>
        )}

        {/* Solo mode indicator */}
        {soloChannelId !== null && (
          <>
            <div className="w-px h-3" style={{ background: "oklch(0.20 0.015 260)" }} />
            <span className="text-[10px] text-primary font-medium">Solo mode active</span>
          </>
        )}

        {/* Right side: admin + actions */}
        <div className="ml-auto flex items-center gap-2">
          {soloChannelId !== null && (
            <button
              onClick={() => setSoloChannelId(null)}
              className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded"
              style={{ background: "oklch(0.65 0.18 250 / 0.15)", color: "oklch(0.75 0.18 250)", border: "1px solid oklch(0.65 0.18 250 / 0.3)" }}
            >
              <VolumeX className="w-2.5 h-2.5" /> Clear Solo
            </button>
          )}
          {user?.role === "admin" && (
            <Link href="/admin">
              <button
                className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                style={{ border: "1px solid oklch(0.22 0.015 260)" }}
              >
                <Settings className="w-2.5 h-2.5" /> Admin
              </button>
            </Link>
          )}
        </div>
      </div>

      {/* ── 2. Top Navigation Bar ────────────────────────────────────────────── */}
      <header
        className="flex items-center gap-0 shrink-0 sticky top-0 z-30"
        style={{ background: "oklch(0.10 0.01 260)", borderBottom: "1px solid oklch(0.20 0.015 260)" }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2 px-4 py-2 border-r shrink-0"
          style={{ borderColor: "oklch(0.20 0.015 260)" }}>
          <div className="w-6 h-6 rounded-md flex items-center justify-center"
            style={{ background: "oklch(0.65 0.18 250)" }}>
            <Tv2 className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <h1 className="text-xs font-bold text-foreground tracking-wide leading-tight">Sentinel</h1>
            <p className="text-[9px] text-muted-foreground leading-tight">Live Intelligence</p>
          </div>
        </div>

        {/* Tab navigation */}
        <nav className="flex items-stretch flex-1 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-all shrink-0 border-b-2",
                activeTab === tab.id
                  ? "text-foreground border-primary"
                  : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
              )}
              style={{
                background: activeTab === tab.id ? "oklch(0.65 0.18 250 / 0.08)" : "transparent",
              }}
            >
              <span className={cn(activeTab === tab.id ? "text-primary" : "text-muted-foreground")}>
                {tab.icon}
              </span>
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                  style={{
                    background: activeTab === tab.id ? "oklch(0.65 0.18 250 / 0.2)" : "oklch(0.15 0.012 260)",
                    color: activeTab === tab.id ? "oklch(0.75 0.18 250)" : "oklch(0.55 0.01 260)",
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* ── Main scrollable content ─────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">

        {/* ══ SECTION 1: Live News ════════════════════════════════════════════ */}
        <section ref={newsRef} className="border-b" style={{ borderColor: "oklch(0.18 0.012 260)" }}>
          <div className="p-3">
            {channelsLoading ? (
              <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs">Loading channels...</span>
              </div>
            ) : activeChannels.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">
                No channels configured.
              </div>
            ) : (
              <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {activeChannels.map(channel => (
                  <CardShell key={channel.id} style={{ aspectRatio: "16/10" }}>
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
            )}
          </div>
        </section>

        {/* ══ SECTION 2: Conflict Map (HERO — full width) ═════════════════════ */}
        <section ref={mapRef} className="border-b" style={{ borderColor: "oklch(0.18 0.012 260)" }}>
          <ConflictMap
            style={{ height: "520px", width: "100%" }}
            onEventSelect={handleEventSelect}
            onEventCountChange={handleEventCountChange}
            onLastUpdatedChange={handleLastUpdatedChange}
          />
        </section>

        {/* ══ SECTION 3: Markets ══════════════════════════════════════════════ */}
        <section ref={marketsRef} className="border-b" style={{ borderColor: "oklch(0.18 0.012 260)" }}>
          <div className="p-3 space-y-3">
            {marketsLoading ? (
              <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs">Loading markets...</span>
              </div>
            ) : (
              <>
                {tvCharts.length > 0 && (
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2 px-1">Live Charts</p>
                    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(2, 1fr)", gridAutoRows: "320px" }}>
                      {tvCharts.map(stream => (
                        <CardShell key={stream.id} style={{ height: "320px" }}>
                          <MarketCard stream={stream} />
                        </CardShell>
                      ))}
                    </div>
                  </div>
                )}
                {ytStreams.length > 0 && (
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2 px-1">Financial Streams</p>
                    <div className="grid gap-2"
                      style={{ gridTemplateColumns: `repeat(${Math.min(ytStreams.length, 4)}, 1fr)`, height: "180px" }}>
                      {ytStreams.slice(0, 4).map(stream => (
                        <CardShell key={stream.id} style={{ height: "180px" }}>
                          <MarketCard stream={stream} />
                        </CardShell>
                      ))}
                    </div>
                  </div>
                )}
                {activeMarkets.length === 0 && (
                  <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">
                    No market streams configured.
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* ══ SECTION 4: Social Signals ═══════════════════════════════════════ */}
        <section ref={socialRef}>
          <div className="p-3">
            {xLoading ? (
              <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs">Loading feeds...</span>
              </div>
            ) : activeXAccounts.length === 0 ? (
              <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">
                No X accounts configured.
              </div>
            ) : (
              <div className="grid gap-2"
                style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gridAutoRows: "460px" }}>
                {activeXAccounts.map(account => (
                  <CardShell key={account.id} style={{ height: "460px" }}>
                    <XTimelineCard
                      account={account}
                      tweets={tweets ?? []}
                      isLoading={tweetsLoading}
                    />
                  </CardShell>
                ))}
              </div>
            )}
          </div>
        </section>

      </main>

      {/* ── Event Detail Sidebar ─────────────────────────────────────────────── */}
      <EventDetailSidebar
        event={selectedEvent}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
    </div>
  );
}
