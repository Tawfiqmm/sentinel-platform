import type { MarketStream } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useRef, useCallback, useState } from "react";
import { Maximize2, Power, TrendingUp, Tv2, Volume2, VolumeX } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MarketCardProps {
  stream: MarketStream;
  featured?: boolean;
}

export default function MarketCard({ stream, featured = false }: MarketCardProps) {
  const utils = trpc.useUtils();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [volume, setVolume] = useState(60);
  const [isMuted, setIsMuted] = useState(true); // market streams muted by default

  const toggleActive = trpc.marketStreams.toggleActive.useMutation({
    onSuccess: () => utils.marketStreams.list.invalidate(),
    onError: () => toast.error("Failed to update stream"),
  });

  const isOff = !stream.isActive;
  const isYoutube = stream.type === "youtube";

  const handleFullscreen = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe?.requestFullscreen) iframe.requestFullscreen();
  }, []);

  const tvEmbedUrl = `https://s.tradingview.com/widgetembed/?frameElementId=tv_${stream.id}&symbol=${encodeURIComponent(stream.symbol)}&interval=1&hidesidetoolbar=1&hidetoptoolbar=0&symboledit=1&saveimage=0&toolbarbg=0d0d14&studies=[]&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=1&showpopupbutton=0&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en&utm_source=&utm_medium=widget&utm_campaign=chart`;

  const ytEmbedUrl = `https://www.youtube.com/embed/${stream.symbol}?autoplay=1&mute=${isMuted ? 1 : 0}&rel=0&modestbranding=1`;

  return (
    <div className={cn(
      "relative flex flex-col rounded-lg overflow-hidden border transition-all duration-300 h-full",
      isOff ? "border-border/20 opacity-50" : "border-border/50 channel-card-active"
    )} style={{ background: "oklch(0.12 0.01 260)" }}>

      {/* Content */}
      <div className="relative flex-1" style={{ minHeight: 0 }}>
        {isOff ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Power className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Off</span>
          </div>
        ) : isYoutube ? (
          <iframe
            ref={iframeRef}
            src={ytEmbedUrl}
            title={stream.title}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            frameBorder="0"
          />
        ) : (
          <iframe
            ref={iframeRef}
            src={tvEmbedUrl}
            title={stream.title}
            className="absolute inset-0 w-full h-full"
            allowFullScreen
            frameBorder="0"
          />
        )}

        {/* Type badge */}
        {!isOff && (
          <div className={cn(
            "absolute top-1.5 left-1.5 flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full pointer-events-none",
            isYoutube
              ? "bg-red-600/90 text-white"
              : "bg-emerald-600/90 text-white"
          )}>
            {isYoutube ? (
              <><span className="live-badge w-1 h-1 rounded-full bg-white inline-block" /> LIVE</>
            ) : (
              <><TrendingUp className="w-2.5 h-2.5" /> CHART</>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-t border-border/30 shrink-0"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <div className="flex items-center gap-1 shrink-0">
          {isYoutube ? <Tv2 className="w-3 h-3 text-red-400" /> : <TrendingUp className="w-3 h-3 text-emerald-400" />}
        </div>
        <span className="flex-1 text-[11px] font-semibold text-foreground truncate min-w-0">{stream.title}</span>

        {/* Volume (only for YouTube streams) */}
        {isYoutube && (
          <>
            <button onClick={() => setIsMuted(m => !m)}
              className={cn("p-0.5 rounded transition-colors shrink-0",
                isMuted ? "text-muted-foreground" : "text-foreground hover:text-primary")}>
              {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>
            <div className="w-10 shrink-0">
              <Slider min={0} max={100} step={1} value={[volume]}
                onValueChange={([v]) => { setVolume(v); if (v > 0) setIsMuted(false); }} className="h-1" />
            </div>
          </>
        )}

        {/* Fullscreen */}
        <button onClick={handleFullscreen} disabled={isOff}
          className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 shrink-0">
          <Maximize2 className="w-3 h-3" />
        </button>

        {/* Power */}
        <button onClick={() => toggleActive.mutate({ id: stream.id, isActive: !stream.isActive })}
          className={cn("p-0.5 rounded transition-colors shrink-0",
            isOff ? "text-muted-foreground hover:text-green-400" : "text-foreground hover:text-destructive")}>
          <Power className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
