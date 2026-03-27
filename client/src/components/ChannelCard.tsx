import type { Channel } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useRef, useState, useCallback } from "react";
import { Volume2, VolumeX, Maximize2, Power, Headphones, Info } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ChannelCardProps {
  channel: Channel;
  isSoloed: boolean;
  soloChannelId: number | null;
  onSolo: (id: number) => void;
  onClearSolo: () => void;
}

export default function ChannelCard({ channel, isSoloed, soloChannelId, onSolo, onClearSolo }: ChannelCardProps) {
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const utils = trpc.useUtils();

  const toggleActive = trpc.channels.toggleActive.useMutation({
    onSuccess: () => utils.channels.list.invalidate(),
    onError: () => toast.error("Failed to update channel"),
  });

  const isForceMuted = soloChannelId !== null && !isSoloed;
  const effectiveVolume = (isMuted || isForceMuted) ? 0 : volume;
  const isOff = !channel.isActive;

  const handleToggle = () => toggleActive.mutate({ id: channel.id, isActive: !channel.isActive });

  const handleFullscreen = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe?.requestFullscreen) iframe.requestFullscreen();
  }, []);

  const handleSolo = () => isSoloed ? onClearSolo() : onSolo(channel.id);

  const embedUrl = `https://www.youtube.com/embed/${channel.videoId}?autoplay=1&mute=${effectiveVolume === 0 ? 1 : 0}&rel=0&modestbranding=1&enablejsapi=1`;

  return (
    <div className={cn(
      "relative flex flex-col rounded-lg overflow-hidden border transition-all duration-300 h-full",
      isOff ? "border-border/20 opacity-50" : "border-border/50",
      isSoloed && "ring-1 ring-primary/70",
      !isOff && "channel-card-active"
    )} style={{ background: "oklch(0.12 0.01 260)" }}>

      {/* Video */}
      <div className="relative w-full flex-1" style={{ minHeight: 0 }}>
        {isOff ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Power className="w-6 h-6 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Off</span>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            src={embedUrl}
            title={channel.title}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            frameBorder="0"
          />
        )}
        {/* Badges */}
        {!isOff && (
          <div className="absolute top-1.5 left-1.5 flex items-center gap-1 bg-red-600/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full pointer-events-none">
            <span className="live-badge w-1 h-1 rounded-full bg-white inline-block" />
            LIVE
          </div>
        )}
        {isSoloed && (
          <div className="absolute top-1.5 right-1.5 bg-primary/90 text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full pointer-events-none">
            SOLO
          </div>
        )}
        {/* Info overlay */}
        {showInfo && (
          <div className="absolute inset-x-0 bottom-0 p-2 text-xs"
            style={{ background: "oklch(0.10 0.01 260 / 0.92)", backdropFilter: "blur(6px)" }}>
            <p className="font-semibold text-foreground truncate">{channel.title}</p>
            {channel.description && <p className="text-muted-foreground mt-0.5 line-clamp-2">{channel.description}</p>}
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-t border-border/30 shrink-0"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <span className="flex-1 text-[11px] font-semibold text-foreground truncate min-w-0">{channel.title}</span>

        {/* Volume */}
        <button onClick={() => setIsMuted(m => !m)}
          className={cn("p-0.5 rounded transition-colors shrink-0",
            isMuted || isForceMuted ? "text-muted-foreground" : "text-foreground hover:text-primary")}>
          {isMuted || effectiveVolume === 0 ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
        </button>
        <div className="w-12 shrink-0">
          <Slider min={0} max={100} step={1} value={[volume]}
            onValueChange={([v]) => { setVolume(v); if (v > 0) setIsMuted(false); }} className="h-1" />
        </div>

        {/* Solo */}
        <button onClick={handleSolo}
          className={cn("p-0.5 rounded transition-colors shrink-0",
            isSoloed ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
          <Headphones className="w-3 h-3" />
        </button>

        {/* Info */}
        <button onClick={() => setShowInfo(s => !s)}
          className={cn("p-0.5 rounded transition-colors shrink-0",
            showInfo ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
          <Info className="w-3 h-3" />
        </button>

        {/* Fullscreen */}
        <button onClick={handleFullscreen} disabled={isOff}
          className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 shrink-0">
          <Maximize2 className="w-3 h-3" />
        </button>

        {/* Power */}
        <button onClick={handleToggle}
          className={cn("p-0.5 rounded transition-colors shrink-0",
            isOff ? "text-muted-foreground hover:text-green-400" : "text-foreground hover:text-destructive")}>
          <Power className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
