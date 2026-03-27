import { type Channel } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useRef, useState, useCallback } from "react";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Power,
  Headphones,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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

  // When another channel is soloed (not this one), force mute
  const isForceMuted = soloChannelId !== null && !isSoloed;
  const effectiveVolume = (isMuted || isForceMuted) ? 0 : volume;
  const isOff = !channel.isActive;

  const handleToggle = () => {
    toggleActive.mutate({ id: channel.id, isActive: !channel.isActive });
  };

  const handleFullscreen = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    if (iframe.requestFullscreen) {
      iframe.requestFullscreen();
    }
  }, []);

  const handleSolo = () => {
    if (isSoloed) {
      onClearSolo();
    } else {
      onSolo(channel.id);
    }
  };

  // Build embed URL with autoplay and mute params
  const embedUrl = `https://www.youtube.com/embed/${channel.videoId}?autoplay=1&mute=${effectiveVolume === 0 ? 1 : 0}&rel=0&modestbranding=1&enablejsapi=1`;

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-xl overflow-hidden border transition-all duration-300",
        isOff
          ? "border-border/30 opacity-50"
          : "border-border/60 channel-card-active",
        isSoloed && "ring-2 ring-primary/60"
      )}
      style={{ background: "oklch(0.12 0.01 260)" }}
    >
      {/* Video area */}
      <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
        {isOff ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 gap-3">
            <Power className="w-8 h-8 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-medium">Channel Off</span>
            <Button size="sm" variant="outline" onClick={handleToggle} className="text-xs">
              Turn On
            </Button>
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

        {/* Live badge */}
        {!isOff && (
          <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-red-600/90 text-white text-xs font-semibold px-2 py-0.5 rounded-full pointer-events-none">
            <span className="live-badge w-1.5 h-1.5 rounded-full bg-white inline-block" />
            LIVE
          </div>
        )}

        {/* Solo indicator */}
        {isSoloed && (
          <div className="absolute top-2 right-2 bg-primary/90 text-primary-foreground text-xs font-semibold px-2 py-0.5 rounded-full pointer-events-none">
            SOLO
          </div>
        )}
      </div>

      {/* Channel info overlay */}
      {showInfo && (
        <div className="absolute inset-x-0 bottom-14 mx-2 rounded-lg p-3 text-sm"
          style={{ background: "oklch(0.10 0.01 260 / 0.95)", backdropFilter: "blur(8px)", border: "1px solid oklch(0.25 0.015 260)" }}>
          <p className="font-semibold text-foreground mb-1">{channel.title}</p>
          {channel.description && (
            <p className="text-muted-foreground text-xs leading-relaxed">{channel.description}</p>
          )}
        </div>
      )}

      {/* Controls bar */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-t border-border/40"
        style={{ background: "oklch(0.13 0.012 260)" }}>

        {/* Channel title */}
        <span className="flex-1 text-xs font-semibold text-foreground truncate min-w-0">
          {channel.title}
        </span>

        {/* Volume control */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setIsMuted(m => !m)}
            className={cn(
              "p-1 rounded transition-colors",
              isMuted ? "text-muted-foreground hover:text-foreground" : "text-foreground hover:text-primary"
            )}
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted || effectiveVolume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <div className="w-16">
            <Slider
              min={0}
              max={100}
              step={1}
              value={[volume]}
              onValueChange={([v]) => { setVolume(v); if (v > 0) setIsMuted(false); }}
              className="h-1"
            />
          </div>
        </div>

        {/* Solo button */}
        <button
          onClick={handleSolo}
          className={cn(
            "p-1 rounded transition-colors",
            isSoloed ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
          title={isSoloed ? "Clear solo" : "Solo this channel"}
        >
          <Headphones className="w-3.5 h-3.5" />
        </button>

        {/* Info button */}
        <button
          onClick={() => setShowInfo(s => !s)}
          className={cn(
            "p-1 rounded transition-colors",
            showInfo ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
          title="Channel info"
        >
          <Info className="w-3.5 h-3.5" />
        </button>

        {/* Fullscreen button */}
        <button
          onClick={handleFullscreen}
          disabled={isOff}
          className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30"
          title="Fullscreen"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Power toggle */}
        <button
          onClick={handleToggle}
          className={cn(
            "p-1 rounded transition-colors",
            isOff ? "text-muted-foreground hover:text-green-400" : "text-foreground hover:text-destructive"
          )}
          title={isOff ? "Turn on" : "Turn off"}
        >
          <Power className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
