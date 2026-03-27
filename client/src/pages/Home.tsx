import { trpc } from "@/lib/trpc";
import { useState } from "react";
import ChannelCard from "@/components/ChannelCard";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { Settings, Tv2, Loader2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  const { data: channels, isLoading } = trpc.channels.list.useQuery();
  const { user } = useAuth();
  const [soloChannelId, setSoloChannelId] = useState<number | null>(null);

  const handleSolo = (id: number) => setSoloChannelId(id);
  const handleClearSolo = () => setSoloChannelId(null);

  const activeChannels = channels ?? [];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.008 260)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-border/40"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "oklch(0.65 0.18 250)" }}>
            <Tv2 className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground tracking-wide">LiveStream Hub</h1>
            <p className="text-xs text-muted-foreground">Multi-Channel News Viewer</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {soloChannelId !== null && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleClearSolo}
              className="text-xs gap-1.5 h-7 border-primary/40 text-primary hover:bg-primary/10"
            >
              <VolumeX className="w-3 h-3" />
              Clear Solo
            </Button>
          )}
          {user?.role === "admin" && (
            <Link href="/admin">
              <Button size="sm" variant="outline" className="text-xs gap-1.5 h-7">
                <Settings className="w-3 h-3" />
                Admin
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* Main grid */}
      <main className="flex-1 p-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-64 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Loading channels...</span>
          </div>
        ) : activeChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3 text-muted-foreground">
            <Tv2 className="w-10 h-10 opacity-30" />
            <p className="text-sm">No channels configured yet.</p>
            {user?.role === "admin" && (
              <Link href="/admin">
                <Button size="sm" variant="outline" className="text-xs">
                  Go to Admin Panel
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div
            className={cn(
              "grid gap-3 h-full",
              activeChannels.length === 1 && "grid-cols-1",
              activeChannels.length === 2 && "grid-cols-2",
              activeChannels.length >= 3 && "grid-cols-2"
            )}
            style={{
              gridTemplateRows: activeChannels.length >= 3
                ? "repeat(2, minmax(0, 1fr))"
                : "minmax(0, 1fr)",
              minHeight: "calc(100vh - 120px)",
            }}
          >
            {activeChannels.slice(0, 4).map((channel) => (
              <ChannelCard
                key={channel.id}
                channel={channel}
                isSoloed={soloChannelId === channel.id}
                soloChannelId={soloChannelId}
                onSolo={handleSolo}
                onClearSolo={handleClearSolo}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-5 py-2 border-t border-border/30 flex items-center justify-between"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <span className="text-xs text-muted-foreground">
          {activeChannels.filter(c => c.isActive).length} of {activeChannels.length} channels active
        </span>
        {soloChannelId !== null && (
          <span className="text-xs text-primary font-medium">
            Solo mode active — other channels muted
          </span>
        )}
      </footer>
    </div>
  );
}
