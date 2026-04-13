import type { Channel } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useRef, useState, useCallback, useEffect } from "react";
import { Volume2, VolumeX, Maximize2, Power, Headphones } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Extend window for YouTube IFrame API
declare global {
  interface Window {
    YT: {
      Player: new (el: HTMLElement | string, opts: object) => YTPlayer;
      PlayerState: { UNSTARTED: number; ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number; CUED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
    _ytApiCallbacks?: Array<() => void>;
    _ytApiLoaded?: boolean;
  }
}

interface YTPlayer {
  setVolume: (v: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

// Load YouTube IFrame API once globally
function loadYTApi(): Promise<void> {
  if (window._ytApiLoaded) return Promise.resolve();
  return new Promise(resolve => {
    if (!window._ytApiCallbacks) window._ytApiCallbacks = [];
    window._ytApiCallbacks.push(resolve);
    if (!document.getElementById('yt-iframe-api')) {
      const script = document.createElement('script');
      script.id = 'yt-iframe-api';
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window._ytApiLoaded = true;
      prev?.();
      window._ytApiCallbacks?.forEach(cb => cb());
      window._ytApiCallbacks = [];
    };
  });
}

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
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const utils = trpc.useUtils();

  const toggleActive = trpc.channels.toggleActive.useMutation({
    onSuccess: () => utils.channels.list.invalidate(),
    onError: () => toast.error("Failed to update channel"),
  });

  const isForceMuted = soloChannelId !== null && !isSoloed;
  const effectiveVolume = (isMuted || isForceMuted) ? 0 : volume;
  const isOff = !channel.isActive || embedError;

  const handleToggle = () => toggleActive.mutate({ id: channel.id, isActive: !channel.isActive });

  const handleFullscreen = useCallback(() => {
    const el = containerRef.current?.querySelector('iframe');
    if (el?.requestFullscreen) el.requestFullscreen();
  }, []);

  const handleSolo = () => isSoloed ? onClearSolo() : onSolo(channel.id);

  // Offline card HTML — injected directly into the container on error
  const offlineCardHTML = `
    <div style="background:#0d1219;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px">
      <span style="font-size:11px;color:#7a95b0;font-family:Inter,sans-serif">${channel.title}</span>
      <span style="font-size:10px;color:#3d5269;font-family:Inter,sans-serif">Stream offline</span>
      <a href="https://www.youtube.com/c/${channel.videoId}" target="_blank" rel="noopener noreferrer"
        style="font-size:9px;color:#4a9eff;font-family:Inter,sans-serif;text-decoration:underline">
        Check channel →
      </a>
    </div>`;

  // Mount YouTube Player API when channel is active
  useEffect(() => {
    if (!channel.isActive || embedError) return;
    const container = containerRef.current;
    if (!container) return;

    let destroyed = false;

    // Create a div for YT.Player to replace
    const playerDiv = document.createElement('div');
    playerDiv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    container.innerHTML = '';
    container.appendChild(playerDiv);

    loadYTApi().then(() => {
      if (destroyed || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(playerDiv, {
        videoId: channel.videoId,
        playerVars: {
          autoplay: 1,
          mute: effectiveVolume === 0 ? 1 : 0,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          showinfo: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          enablejsapi: 1,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e: { target: YTPlayer }) => {
            if (effectiveVolume > 0) {
              e.target.setVolume(effectiveVolume);
              e.target.unMute();
            } else {
              e.target.mute();
            }
          },
          onError: () => {
            // YouTube error — replace entire container with styled offline card
            if (container && !destroyed) {
              container.innerHTML = offlineCardHTML;
              setEmbedError(true);
            }
          },
        },
      });
    });

    return () => {
      destroyed = true;
      try { playerRef.current?.destroy(); } catch {}
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel.isActive, channel.videoId]);

  // Sync volume/mute to player
  useEffect(() => {
    if (!playerRef.current) return;
    try {
      if (effectiveVolume === 0) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
        playerRef.current.setVolume(effectiveVolume);
      }
    } catch {}
  }, [effectiveVolume]);

  return (
    <div className={cn(
      "relative flex flex-col overflow-hidden transition-all duration-300 h-full",
      isSoloed && "ring-1 ring-primary/70",
    )} style={{ background: "#0d1219" }}>

      {/* Video / Offline card */}
      <div className="relative w-full flex-1" style={{ minHeight: 0 }}>
        {isOff && !channel.isActive ? (
          /* Manually disabled — show offline card */
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5" style={{ background: "#0d1219" }}>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#7a95b0" }}>{channel.title}</span>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "10px", color: "#3d5269" }}>Stream offline</span>
            <a
              href={`https://www.youtube.com/c/${channel.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: "'Inter', sans-serif", fontSize: "9px", color: "#4a9eff", textDecoration: "underline" }}
            >
              Check channel →
            </a>
          </div>
        ) : (
          /* YouTube Player API mounts here — also handles error→offline card via innerHTML */
          <>
            <div
              ref={containerRef}
              className="absolute inset-0 w-full h-full"
              style={{ background: "#0d1219" }}
            />
            {/* Transparent overlay blocks YouTube pause screen / logo overlay */}
            <div
              className="absolute inset-0 w-full h-full"
              style={{ pointerEvents: "all", zIndex: 1, background: "transparent", cursor: "default" }}
            />
          </>
        )}

        {/* LIVE badge */}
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
          style={{ color: "#3d5269" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = isOff ? "#34d399" : "#ff5555"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
        >
          <Power className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
