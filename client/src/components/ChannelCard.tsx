import type { Channel } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useRef, useState, useCallback, useEffect } from "react";
import { Volume2, VolumeX, Maximize2, Power, Headphones } from "lucide-react";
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
  const [embedError, setEmbedError] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const utils = trpc.useUtils();

  // Listen for YouTube IFrame API postMessage events to detect stream errors
  useEffect(() => {
    if (!channel.isActive) return;
    const handler = (event: MessageEvent) => {
      if (event.origin !== 'https://www.youtube.com') return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        // YouTube sends {event: 'onError', info: errorCode} — codes 2,5,100,101,150 = unavailable
        if (data?.event === 'onError' && [2, 5, 100, 101, 150].includes(data?.info)) {
          setEmbedError(true);
        }
        // Also catch infoDelivery with playerState -1 after long wait (unstarted = no stream)
        if (data?.event === 'infoDelivery' && data?.info?.playerState === 5) {
          setEmbedError(true);
        }
      } catch {}
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [channel.isActive, channel.videoId]);

  const toggleActive = trpc.channels.toggleActive.useMutation({
    onSuccess: () => utils.channels.list.invalidate(),
    onError: () => toast.error("Failed to update channel"),
  });

  const isForceMuted = soloChannelId !== null && !isSoloed;
  const effectiveVolume = (isMuted || isForceMuted) ? 0 : volume;
  const isOff = !channel.isActive || embedError;

  const handleToggle = () => toggleActive.mutate({ id: channel.id, isActive: !channel.isActive });

  const handleFullscreen = useCallback(() => {
    const iframe = iframeRef.current;
    if (iframe?.requestFullscreen) iframe.requestFullscreen();
  }, []);

  const handleSolo = () => isSoloed ? onClearSolo() : onSolo(channel.id);

  const embedUrl = `https://www.youtube.com/embed/${channel.videoId}?autoplay=1&mute=${effectiveVolume === 0 ? 1 : 0}&rel=0&modestbranding=1&enablejsapi=1&controls=0&disablekb=1&fs=0&iv_load_policy=3`;

  return (
    <div className={cn(
      "relative flex flex-col overflow-hidden transition-all duration-300 h-full",
      isSoloed && "ring-1 ring-primary/70",
    )} style={{ background: "#0d1219" }}>

      {/* Video / Offline card */}
      <div className="relative w-full flex-1" style={{ minHeight: 0 }}>
        {isOff ? (
          /* Offline card — same dimensions as live embed */
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5" style={{ background: "#0d1219" }}>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#7a95b0" }}>{channel.title}</span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "10px", color: "#3d5269" }}>Stream offline</span>
            <a
              href={`https://www.youtube.com/channel/${channel.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "9px", color: "#4a9eff", textDecoration: "underline" }}
            >
              Check channel →
            </a>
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
            onError={() => setEmbedError(true)}
            onLoad={(e) => {
              // Detect YouTube error pages: if the iframe navigates to an error URL, show offline card
              try {
                const src = (e.currentTarget as HTMLIFrameElement).src;
                if (src.includes('error') || src.includes('unavailable')) setEmbedError(true);
              } catch {}
            }}
          />
        )}

        {/* LIVE badge — spec: 8px JetBrains Mono · #ff5555 text · rgba(255,85,85,0.15) bg · 1px border · 5px pulsing dot */}
        {!isOff && (
          <div
            className="absolute top-1.5 left-1.5 flex items-center gap-1 pointer-events-none"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "8px",
              textTransform: "uppercase",
              color: "#ff5555",
              background: "rgba(255,85,85,0.15)",
              border: "1px solid rgba(255,85,85,0.3)",
              padding: "2px 6px",
              borderRadius: "2px",
            }}
          >
            <span className="live-pulse rounded-full shrink-0" style={{ width: "5px", height: "5px", background: "#ff5555", display: "inline-block" }} />
            LIVE
          </div>
        )}

        {isSoloed && (
          <div
            className="absolute top-1.5 right-1.5 pointer-events-none"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: "8px",
              textTransform: "uppercase",
              color: "#4a9eff",
              background: "rgba(74,158,255,0.15)",
              border: "1px solid rgba(74,158,255,0.3)",
              padding: "2px 6px",
              borderRadius: "2px",
            }}
          >
            SOLO
          </div>
        )}
      </div>

      {/* Controls bar */}
      <div
        className="flex items-center shrink-0"
        style={{ gap: "8px", padding: "4px 8px", borderTop: "1px solid #1e2d40", background: "#0a0e14" }}
      >
        {/* Channel name */}
        <span
          className="flex-1 truncate min-w-0"
          style={{ fontFamily: "'Inter', sans-serif", fontSize: "10px", fontWeight: 400, color: "#7a95b0" }}
        >
          {channel.title}
        </span>

        {/* Volume */}
        <button
          onClick={() => setIsMuted(m => !m)}
          className="p-0.5 rounded transition-colors shrink-0 cursor-pointer"
          style={{ color: "#3d5269" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#7a95b0"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
        >
          {isMuted || effectiveVolume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <div className="w-12 shrink-0">
          <Slider min={0} max={100} step={1} value={[volume]}
            onValueChange={([v]) => { setVolume(v); if (v > 0) setIsMuted(false); }} className="h-1" />
        </div>

        {/* Solo */}
        <button
          onClick={handleSolo}
          className="p-0.5 rounded transition-colors shrink-0 cursor-pointer"
          style={{ color: isSoloed ? "#4a9eff" : "#3d5269" }}
          onMouseEnter={e => { if (!isSoloed) (e.currentTarget as HTMLElement).style.color = "#7a95b0"; }}
          onMouseLeave={e => { if (!isSoloed) (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
        >
          <Headphones className="w-3.5 h-3.5" />
        </button>

        {/* Fullscreen */}
        <button
          onClick={handleFullscreen}
          disabled={isOff}
          className="p-0.5 rounded transition-colors disabled:opacity-30 shrink-0 cursor-pointer"
          style={{ color: "#3d5269" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#7a95b0"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Power */}
        <button
          onClick={handleToggle}
          className="p-0.5 rounded transition-colors shrink-0 cursor-pointer"
          style={{ color: isOff ? "#3d5269" : "#3d5269" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = isOff ? "#34d399" : "#ff5555"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
        >
          <Power className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
