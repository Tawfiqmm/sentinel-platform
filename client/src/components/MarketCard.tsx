import type { MarketStream } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useRef, useCallback, useState, useEffect } from "react";
import { Maximize2, Power, TrendingUp, Tv2, Volume2, VolumeX } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MarketCardProps {
  stream: MarketStream;
  featured?: boolean;
}

/**
 * TradingViewWidget renders the official TradingView Advanced Chart widget
 * using the script-injection approach (embed-widget-advanced-chart.js).
 * This works on any custom domain, unlike the old widgetembed iframe URL
 * which is blocked by X-Frame-Options on custom domains.
 */
function TradingViewWidget({ symbol, containerId }: { symbol: string; containerId: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Reset initialization flag when symbol/id changes
    initializedRef.current = false;

    function initWidget() {
      if (!container || initializedRef.current) return;
      // Ensure container is in the DOM and has dimensions
      if (!document.contains(container) || container.offsetWidth === 0) return;

      initializedRef.current = true;

      // Clear any previous widget
      container.innerHTML = "";

      const widgetDiv = document.createElement("div");
      widgetDiv.className = "tradingview-widget-container__widget";
      widgetDiv.style.height = "calc(100% - 32px)";
      widgetDiv.style.width = "100%";
      container.appendChild(widgetDiv);

      const copyrightDiv = document.createElement("div");
      copyrightDiv.className = "tradingview-widget-copyright";
      copyrightDiv.innerHTML = `<a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank" style="color:#888;font-size:10px">TradingView</a>`;
      container.appendChild(copyrightDiv);

      const script = document.createElement("script");
      script.type = "text/javascript";
      script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
      script.async = true;
      script.innerHTML = JSON.stringify({
        autosize: true,
        symbol: symbol,
        interval: "60",
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "en",
        backgroundColor: "rgba(13, 13, 20, 1)",
        gridColor: "rgba(255, 255, 255, 0.04)",
        hide_side_toolbar: true,
        hide_top_toolbar: false,
        hide_legend: false,
        hide_volume: false,
        allow_symbol_change: false,
        save_image: false,
        withdateranges: true,
        calendar: false,
        studies: [],
        container_id: containerId,
      });

      container.appendChild(script);
    }

    // Use IntersectionObserver to only init when the container is actually visible
    // This prevents the contentWindow error when the widget is in a hidden section
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          // Small delay to ensure layout is complete
          setTimeout(initWidget, 50);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(container);

    // Also try immediately in case it's already visible
    setTimeout(initWidget, 100);

    return () => {
      observer.disconnect();
      initializedRef.current = false;
      if (container) container.innerHTML = "";
    };
  }, [symbol, containerId]);

  return (
    <div
      ref={containerRef}
      className="tradingview-widget-container"
      style={{ height: "100%", width: "100%" }}
    />
  );
}

export default function MarketCard({ stream }: MarketCardProps) {
  const utils = trpc.useUtils();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [volume, setVolume] = useState(60);
  const [isMuted, setIsMuted] = useState(true);

  const toggleActive = trpc.marketStreams.toggleActive.useMutation({
    onSuccess: () => utils.marketStreams.list.invalidate(),
    onError: () => toast.error("Failed to update stream"),
  });

  const isOff = !stream.isActive;
  const isYoutube = stream.type === "youtube";

  const handleFullscreen = useCallback(() => {
    const el = isYoutube ? iframeRef.current : cardRef.current;
    if (el?.requestFullscreen) el.requestFullscreen();
  }, [isYoutube]);

  const ytEmbedUrl = `https://www.youtube.com/embed/${stream.symbol}?autoplay=1&mute=${isMuted ? 1 : 0}&rel=0&modestbranding=1&controls=0&showinfo=0&disablekb=1&fs=0&iv_load_policy=3&playsinline=1`;
  const containerId = `tv_widget_${stream.id}`;

  return (
    <div
      ref={cardRef}
      className={cn(
        "relative flex flex-col overflow-hidden transition-all duration-300 h-full",
        isOff ? "opacity-50" : "channel-card-active"
      )}
      style={{ background: "oklch(0.12 0.01 260)" }}
    >
      {/* Content area */}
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
          /* TradingView script-based widget — works on any custom domain */
          <div className="absolute inset-0">
            <TradingViewWidget symbol={stream.symbol} containerId={containerId} />
          </div>
        )}

        {/* Type badge */}
        {!isOff && (
          <div
            className={cn(
              "absolute top-1.5 left-1.5 flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full pointer-events-none z-10",
              isYoutube ? "bg-red-600/90 text-white" : "bg-emerald-600/90 text-white"
            )}
          >
            {isYoutube ? (
              <><span className="live-badge w-1 h-1 rounded-full bg-white inline-block" /> LIVE</>
            ) : (
              <><TrendingUp className="w-2.5 h-2.5" /> CHART</>
            )}
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 border-t border-border/30 shrink-0"
        style={{ background: "oklch(0.11 0.01 260)" }}
      >
        <div className="flex items-center gap-1 shrink-0">
          {isYoutube ? (
            <Tv2 className="w-3 h-3 text-red-400" />
          ) : (
            <TrendingUp className="w-3 h-3 text-emerald-400" />
          )}
        </div>
        <span className="flex-1 text-[11px] font-semibold text-foreground truncate min-w-0">
          {stream.title}
        </span>

        {/* Volume — only for YouTube streams */}
        {isYoutube && (
          <>
            <button
              onClick={() => setIsMuted(m => !m)}
              className={cn(
                "p-0.5 rounded transition-colors shrink-0",
                isMuted ? "text-muted-foreground" : "text-foreground hover:text-primary"
              )}
            >
              {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>
            <div className="w-10 shrink-0">
              <Slider
                min={0} max={100} step={1} value={[volume]}
                onValueChange={([v]) => { setVolume(v); if (v > 0) setIsMuted(false); }}
                className="h-1"
              />
            </div>
          </>
        )}

        {/* Fullscreen */}
        <button
          onClick={handleFullscreen}
          disabled={isOff}
          className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 shrink-0"
          title="Fullscreen"
        >
          <Maximize2 className="w-3 h-3" />
        </button>

        {/* Power toggle */}
        <button
          onClick={() => toggleActive.mutate({ id: stream.id, isActive: !stream.isActive })}
          className={cn(
            "p-0.5 rounded transition-colors shrink-0",
            isOff
              ? "text-muted-foreground hover:text-green-400"
              : "text-foreground hover:text-destructive"
          )}
        >
          <Power className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
