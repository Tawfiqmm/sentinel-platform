import { trpc } from "@/lib/trpc";
import { useState } from "react";
import ChannelCard from "@/components/ChannelCard";
import MarketCard from "@/components/MarketCard";
import XTimelineCard from "@/components/XTimelineCard";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import {
  Settings, Tv2, Loader2, VolumeX, TrendingUp, Twitter,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function SectionHeader({
  icon,
  label,
  sublabel,
  count,
  collapsed,
  onToggle,
  extra,
}: {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  count?: number;
  collapsed: boolean;
  onToggle: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-2 cursor-pointer select-none group"
      style={{ background: "oklch(0.11 0.01 260)", borderBottom: "1px solid oklch(0.20 0.015 260)" }}
      onClick={onToggle}
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
          style={{ background: "oklch(0.65 0.18 250 / 0.15)", border: "1px solid oklch(0.65 0.18 250 / 0.3)" }}>
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-foreground uppercase tracking-widest">{label}</span>
            {count !== undefined && (
              <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-full font-medium">
                {count}
              </span>
            )}
          </div>
          {sublabel && <p className="text-[10px] text-muted-foreground">{sublabel}</p>}
        </div>
      </div>
      {extra}
      <button className="p-0.5 rounded text-muted-foreground group-hover:text-foreground transition-colors shrink-0">
        {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

export default function Home() {
  const { data: channels, isLoading: channelsLoading } = trpc.channels.list.useQuery();
  const { data: marketStreams, isLoading: marketsLoading } = trpc.marketStreams.list.useQuery();
  const { data: xAccounts, isLoading: xLoading } = trpc.xAccounts.list.useQuery();
  const { data: tweets, isLoading: tweetsLoading } = trpc.tweets.list.useQuery(
    undefined,
    { refetchInterval: 5 * 60 * 1000 } // auto-refresh every 5 minutes
  );
  const { user } = useAuth();

  const [soloChannelId, setSoloChannelId] = useState<number | null>(null);
  const [layer1Collapsed, setLayer1Collapsed] = useState(false);
  const [layer2Collapsed, setLayer2Collapsed] = useState(false);
  const [layer3Collapsed, setLayer3Collapsed] = useState(false);

  const activeChannels = channels ?? [];
  const activeMarkets = marketStreams ?? [];
  const activeXAccounts = xAccounts ?? [];

  const tvCharts = activeMarkets.filter(m => m.type === "tradingview");
  const ytStreams = activeMarkets.filter(m => m.type === "youtube");

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.008 260)" }}>

      {/* ── Top Header ─────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-5 py-2.5 border-b border-border/40 shrink-0"
        style={{ background: "oklch(0.10 0.01 260)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: "oklch(0.65 0.18 250)" }}>
            <Tv2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground tracking-wide">LiveStream Hub</h1>
            <p className="text-[10px] text-muted-foreground">News · Markets · Social Intelligence</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {soloChannelId !== null && (
            <Button size="sm" variant="outline" onClick={() => setSoloChannelId(null)}
              className="text-[11px] gap-1 h-6 border-primary/40 text-primary hover:bg-primary/10 px-2">
              <VolumeX className="w-3 h-3" /> Clear Solo
            </Button>
          )}
          {user?.role === "admin" && (
            <Link href="/admin">
              <Button size="sm" variant="outline" className="text-[11px] gap-1 h-6 px-2">
                <Settings className="w-3 h-3" /> Admin
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* ── Main scrollable content ─────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">

        {/* ══ LAYER 1: News Channels ══════════════════════════════════════════ */}
        <section className="border-b border-border/30">
          <SectionHeader
            icon={<Tv2 className="w-3.5 h-3.5 text-primary" />}
            label="Live News"
            sublabel="Breaking news from around the world"
            count={activeChannels.filter(c => c.isActive).length}
            collapsed={layer1Collapsed}
            onToggle={() => setLayer1Collapsed(c => !c)}
            extra={
              soloChannelId !== null && (
                <span className="text-[10px] text-primary font-medium mr-2">Solo active</span>
              )
            }
          />
          {!layer1Collapsed && (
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
                    <div key={channel.id} style={{ aspectRatio: "16/10" }}>
                      <ChannelCard
                        channel={channel}
                        isSoloed={soloChannelId === channel.id}
                        soloChannelId={soloChannelId}
                        onSolo={setSoloChannelId}
                        onClearSolo={() => setSoloChannelId(null)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ══ LAYER 2: Markets ════════════════════════════════════════════════ */}
        <section className="border-b border-border/30">
          <SectionHeader
            icon={<TrendingUp className="w-3.5 h-3.5 text-emerald-400" />}
            label="Markets"
            sublabel="Live charts &amp; financial streams"
            count={activeMarkets.filter(m => m.isActive).length}
            collapsed={layer2Collapsed}
            onToggle={() => setLayer2Collapsed(c => !c)}
          />
          {!layer2Collapsed && (
            <div className="p-3 space-y-3">
              {marketsLoading ? (
                <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-xs">Loading markets...</span>
                </div>
              ) : (
                <>  
                  {/* ── TradingView Charts: Featured + Supporting layout ── */}
                  {tvCharts.length > 0 && (
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2 px-1">Live Charts</p>
                      {tvCharts.length === 1 ? (
                        /* Single chart — full width */
                        <div style={{ height: "340px" }}>
                          <MarketCard stream={tvCharts[0]} />
                        </div>
                      ) : (
                        /* Featured (left, large) + Supporting grid (right) */
                        <div className="flex gap-2" style={{ height: "340px" }}>
                          {/* Primary chart — takes 50% width, full height */}
                          <div className="flex-none" style={{ width: "50%" }}>
                            <MarketCard stream={tvCharts[0]} featured />
                          </div>
                          {/* Supporting charts — 2×2 grid on the right */}
                          <div
                            className="flex-1 grid gap-2"
                            style={{
                              gridTemplateColumns: "repeat(2, 1fr)",
                              gridTemplateRows: "repeat(2, 1fr)",
                            }}
                          >
                            {tvCharts.slice(1, 5).map(stream => (
                              <MarketCard key={stream.id} stream={stream} />
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Overflow charts (7th+) shown as a small row below */}
                      {tvCharts.length > 5 && (
                        <div className="grid gap-2 mt-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}>
                          {tvCharts.slice(5).map(stream => (
                            <div key={stream.id} style={{ height: "160px" }}>
                              <MarketCard stream={stream} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Financial YouTube Streams: side-by-side compact strip ── */}
                  {ytStreams.length > 0 && (
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2 px-1">Financial Streams</p>
                      <div
                        className="grid gap-2"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(ytStreams.length, 4)}, 1fr)`,
                          height: "180px",
                        }}
                      >
                        {ytStreams.slice(0, 4).map(stream => (
                          <MarketCard key={stream.id} stream={stream} />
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
          )}
        </section>

        {/* ══ LAYER 3: X / Twitter ════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={<Twitter className="w-3.5 h-3.5 text-sky-400" />}
            label="Social Signals"
            sublabel="Live X feeds from key accounts"
            count={activeXAccounts.filter(a => a.isActive).length}
            collapsed={layer3Collapsed}
            onToggle={() => setLayer3Collapsed(c => !c)}
          />
          {!layer3Collapsed && (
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
                <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" style={{ gridAutoRows: "400px" }}>
                  {activeXAccounts.map(account => (
                    <XTimelineCard
                      key={account.id}
                      account={account}
                      tweets={tweets ?? []}
                      isLoading={tweetsLoading}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

      </main>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer className="px-5 py-1.5 border-t border-border/30 flex items-center justify-between shrink-0"
        style={{ background: "oklch(0.10 0.01 260)" }}>
        <div className="flex items-center gap-4">
          <span className="text-[10px] text-muted-foreground">
            <span className="text-foreground font-medium">{activeChannels.filter(c => c.isActive).length}</span> news
          </span>
          <span className="text-[10px] text-muted-foreground">
            <span className="text-foreground font-medium">{activeMarkets.filter(m => m.isActive).length}</span> markets
          </span>
          <span className="text-[10px] text-muted-foreground">
            <span className="text-foreground font-medium">{activeXAccounts.filter(a => a.isActive).length}</span> feeds
          </span>
        </div>
        {soloChannelId !== null && (
          <span className="text-[10px] text-primary font-medium">Solo mode — other channels muted</span>
        )}
      </footer>
    </div>
  );
}
