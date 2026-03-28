import { trpc } from "@/lib/trpc";
import { useState } from "react";
import ChannelCard from "@/components/ChannelCard";
import MarketCard from "@/components/MarketCard";
import XTimelineCard from "@/components/XTimelineCard";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import {
  Settings, Tv2, Loader2, VolumeX, TrendingUp, Twitter,
} from "lucide-react";
import { Button } from "@/components/ui/button";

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

  const activeChannels = channels ?? [];
  const activeMarkets = marketStreams ?? [];
  const activeXAccounts = xAccounts ?? [];
  const safeTweets = tweets ?? [];

  const tvCharts = activeMarkets.filter(m => m.type === "tradingview" && m.isActive);
  const ytStreams = activeMarkets.filter(m => m.type === "youtube" && m.isActive);

  return (
    <div
      className="flex flex-col"
      style={{
        height: "100dvh",
        background: "oklch(0.08 0.008 260)",
        overflow: "hidden",
      }}
    >
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header
        className="flex items-center justify-between px-4 shrink-0"
        style={{
          height: "36px",
          background: "oklch(0.10 0.01 260)",
          borderBottom: "1px solid oklch(0.20 0.015 260)",
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-5 h-5 rounded flex items-center justify-center"
            style={{ background: "oklch(0.65 0.18 250)" }}
          >
            <Tv2 className="w-3 h-3 text-white" />
          </div>
          <span className="text-xs font-bold text-foreground tracking-wide">LiveStream Hub</span>
          <span className="text-[10px] text-muted-foreground hidden sm:block">
            News · Markets · Social Intelligence
          </span>
        </div>
        <div className="flex items-center gap-2">
          {soloChannelId !== null && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSoloChannelId(null)}
              className="text-[10px] gap-1 h-5 border-primary/40 text-primary hover:bg-primary/10 px-2 py-0"
            >
              <VolumeX className="w-2.5 h-2.5" /> Clear Solo
            </Button>
          )}
          {user?.role === "admin" && (
            <Link href="/admin">
              <Button size="sm" variant="outline" className="text-[10px] gap-1 h-5 px-2 py-0">
                <Settings className="w-2.5 h-2.5" /> Admin
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* ── Three-layer body — fills remaining height ───────────────────────── */}
      <div
        className="flex-1 flex flex-col"
        style={{ minHeight: 0, overflow: "hidden" }}
      >

        {/* ══ LAYER 1: News Channels — 22% of body height ══════════════════════ */}
        <section
          className="shrink-0 flex flex-col"
          style={{
            height: "22%",
            borderBottom: "1px solid oklch(0.18 0.012 260)",
          }}
        >
          <div
            className="flex items-center gap-2 px-3 shrink-0"
            style={{
              height: "22px",
              background: "oklch(0.11 0.01 260)",
              borderBottom: "1px solid oklch(0.18 0.012 260)",
            }}
          >
            <Tv2 className="w-3 h-3 text-primary" />
            <span className="text-[10px] font-bold text-foreground uppercase tracking-widest">Live News</span>
            <span className="text-[10px] text-muted-foreground">
              {activeChannels.filter(c => c.isActive).length} active
            </span>
          </div>

          <div className="flex-1 p-1.5 overflow-hidden" style={{ minHeight: 0 }}>
            {channelsLoading ? (
              <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="text-xs">Loading channels…</span>
              </div>
            ) : activeChannels.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-xs">
                No channels configured. Visit Admin to add channels.
              </div>
            ) : (
              <div
                className="grid h-full gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(activeChannels.length, 6)}, 1fr)`,
                }}
              >
                {activeChannels.slice(0, 6).map(channel => (
                  <ChannelCard
                    key={channel.id}
                    channel={channel}
                    isSoloed={soloChannelId === channel.id}
                    soloChannelId={soloChannelId}
                    onSolo={setSoloChannelId}
                    onClearSolo={() => setSoloChannelId(null)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ══ LAYER 2: Markets — 44% of body height ════════════════════════════ */}
        <section
          className="shrink-0 flex flex-col"
          style={{
            height: "44%",
            borderBottom: "1px solid oklch(0.18 0.012 260)",
          }}
        >
          <div
            className="flex items-center gap-2 px-3 shrink-0"
            style={{
              height: "22px",
              background: "oklch(0.11 0.01 260)",
              borderBottom: "1px solid oklch(0.18 0.012 260)",
            }}
          >
            <TrendingUp className="w-3 h-3 text-emerald-400" />
            <span className="text-[10px] font-bold text-foreground uppercase tracking-widest">Markets</span>
            <span className="text-[10px] text-muted-foreground">
              {tvCharts.length} charts · {ytStreams.length} streams
            </span>
          </div>

          <div className="flex-1 flex gap-1.5 p-1.5 overflow-hidden" style={{ minHeight: 0 }}>
            {marketsLoading ? (
              <div className="flex items-center justify-center w-full gap-2 text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="text-xs">Loading markets…</span>
              </div>
            ) : (
              <>
                {/* TradingView charts — 2 rows × 3 cols */}
                {tvCharts.length > 0 && (
                  <div
                    className="grid gap-1.5"
                    style={{
                      flex: "3",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gridTemplateRows: "repeat(2, 1fr)",
                      minWidth: 0,
                    }}
                  >
                    {tvCharts.slice(0, 6).map(stream => (
                      <MarketCard key={stream.id} stream={stream} />
                    ))}
                  </div>
                )}

                {/* Financial YouTube streams — vertical column */}
                {ytStreams.length > 0 && (
                  <div
                    className="flex flex-col gap-1.5"
                    style={{ flex: "1", minWidth: 0 }}
                  >
                    {ytStreams.slice(0, 2).map(stream => (
                      <div key={stream.id} className="flex-1" style={{ minHeight: 0 }}>
                        <MarketCard stream={stream} />
                      </div>
                    ))}
                  </div>
                )}

                {activeMarkets.length === 0 && (
                  <div className="flex items-center justify-center w-full text-muted-foreground text-xs">
                    No market streams configured. Visit Admin to add markets.
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* ══ LAYER 3: X Social Signals — 34% of body height ══════════════════ */}
        <section
          className="flex-1 flex flex-col"
          style={{ minHeight: 0 }}
        >
          <div
            className="flex items-center gap-2 px-3 shrink-0"
            style={{
              height: "22px",
              background: "oklch(0.11 0.01 260)",
              borderBottom: "1px solid oklch(0.18 0.012 260)",
            }}
          >
            <Twitter className="w-3 h-3 text-sky-400" />
            <span className="text-[10px] font-bold text-foreground uppercase tracking-widest">Social Signals</span>
            <span className="text-[10px] text-muted-foreground">
              {activeXAccounts.filter(a => a.isActive).length} feeds
            </span>
          </div>

          <div className="flex-1 p-1.5 overflow-hidden" style={{ minHeight: 0 }}>
            {xLoading ? (
              <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="text-xs">Loading feeds…</span>
              </div>
            ) : activeXAccounts.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-xs">
                No X accounts configured. Visit Admin to add accounts.
              </div>
            ) : (
              <div
                className="grid h-full gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(activeXAccounts.length, 6)}, 1fr)`,
                }}
              >
                {activeXAccounts.slice(0, 6).map(account => (
                  <XTimelineCard
                    key={account.id}
                    account={account}
                    tweets={safeTweets}
                    isLoading={tweetsLoading}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
