/**
 * ConflictMap — Live Conflict Event Map
 * Displays recent ACLED conflict events on a dark Google Map.
 * Events auto-refresh every 30 minutes via the server cache.
 * Clicking a marker fires onEventSelect instead of a floating popup.
 */

/// <reference types="@types/google.maps" />

import { useEffect, useRef, useCallback, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Loader2, AlertTriangle, RefreshCw, Map as MapIcon } from "lucide-react";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    google?: typeof google;
    _conflictMapScriptLoaded?: boolean;
  }
}

const API_KEY = import.meta.env.VITE_FRONTEND_FORGE_API_KEY;
const FORGE_BASE_URL =
  import.meta.env.VITE_FRONTEND_FORGE_API_URL || "https://forge.butterfly-effect.dev";
const MAPS_PROXY_URL = `${FORGE_BASE_URL}/v1/maps/proxy`;

export const DARK_MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#0a0e1a" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0a0e1a" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#4a6fa5" }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#1a2744" }] },
  { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#0d1420" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#0d1420" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1a2744" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#1e3060" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#0d1420" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#060c18" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#1a3060" }] },
];

export const EVENT_COLORS: Record<string, { fill: string; label: string }> = {
  "Explosions/Remote violence": { fill: "#ff3b30", label: "Strike / Explosion" },
  "Battles":                    { fill: "#ff9500", label: "Armed Clash" },
  "Violence against civilians": { fill: "#ff2d55", label: "Civilian Attack" },
  "Protests":                   { fill: "#34aadc", label: "Protest" },
  "Riots":                      { fill: "#5ac8fa", label: "Riot" },
  "Strategic developments":     { fill: "#4cd964", label: "Strategic Event" },
  "default":                    { fill: "#ff9500", label: "Conflict Event" },
};

export function getEventColor(eventType: string) {
  return EVENT_COLORS[eventType] ?? EVENT_COLORS["default"];
}

export type ConflictEvent = {
  id: string;
  lat: number;
  lng: number;
  eventType: string;
  subEventType?: string;
  location: string;
  country: string;
  date: string;
  notes: string;
  fatalities: number;
  actor1?: string;
};

function buildMarkerSvg(fill: string, size = 14): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 3}" height="${size * 3}" viewBox="0 0 ${size * 3} ${size * 3}">
    <circle cx="${size * 1.5}" cy="${size * 1.5}" r="${size * 1.4}" fill="${fill}" opacity="0.15"/>
    <circle cx="${size * 1.5}" cy="${size * 1.5}" r="${size * 0.9}" fill="${fill}" opacity="0.35"/>
    <circle cx="${size * 1.5}" cy="${size * 1.5}" r="${size * 0.5}" fill="${fill}" opacity="1"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

let mapScriptPromise: Promise<void> | null = null;

function loadMapScript(): Promise<void> {
  if (window._conflictMapScriptLoaded && window.google?.maps) return Promise.resolve();
  if (mapScriptPromise) return mapScriptPromise;
  mapScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${MAPS_PROXY_URL}/maps/api/js?key=${API_KEY}&v=weekly`;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => { window._conflictMapScriptLoaded = true; resolve(); };
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  });
  return mapScriptPromise;
}

interface ConflictMapProps {
  className?: string;
  style?: React.CSSProperties;
  onEventSelect?: (event: ConflictEvent) => void;
  onEventCountChange?: (count: number) => void;
  onLastUpdatedChange?: (date: Date) => void;
}

export default function ConflictMap({
  className,
  style,
  onEventSelect,
  onEventCountChange,
  onLastUpdatedChange,
}: ConflictMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [eventCount, setEventCount] = useState(0);

  const { data: events, isLoading, error, refetch } = trpc.conflictMap.events.useQuery(
    undefined,
    { refetchInterval: 30 * 60 * 1000 }
  );

  useEffect(() => {
    let cancelled = false;
    loadMapScript()
      .then(() => {
        if (cancelled || !mapContainer.current) return;
        const map = new window.google!.maps.Map(mapContainer.current, {
          zoom: 4,
          center: { lat: 32.0, lng: 38.0 },
          mapTypeId: "roadmap",
          styles: DARK_MAP_STYLE,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: "greedy",
          backgroundColor: "#0a0e1a",
        });
        mapRef.current = map;
        setMapReady(true);
      })
      .catch(e => { if (!cancelled) setMapError(e.message); });
    return () => { cancelled = true; };
  }, []);

  const placeMarkers = useCallback((evts: ConflictEvent[]) => {
    if (!mapRef.current || !window.google) return;
    markersRef.current.forEach(m => m.setMap(null));
    markersRef.current = [];

    evts.forEach(evt => {
      const color = getEventColor(evt.eventType);
      const marker = new window.google!.maps.Marker({
        position: { lat: evt.lat, lng: evt.lng },
        map: mapRef.current!,
        icon: {
          url: buildMarkerSvg(color.fill),
          scaledSize: new window.google!.maps.Size(42, 42),
          anchor: new window.google!.maps.Point(21, 21),
        },
        title: evt.location,
        optimized: false,
      });

      marker.addListener("click", () => {
        onEventSelect?.(evt);
      });

      markersRef.current.push(marker);
    });

    const now = new Date();
    setEventCount(evts.length);
    setLastUpdated(now);
    onEventCountChange?.(evts.length);
    onLastUpdatedChange?.(now);
  }, [onEventSelect, onEventCountChange, onLastUpdatedChange]);

  useEffect(() => {
    if (mapReady && events) placeMarkers(events as ConflictEvent[]);
  }, [mapReady, events, placeMarkers]);

  return (
    <div
      className={cn("relative flex flex-col overflow-hidden", className)}
      style={{ background: "#0a0e1a", ...style }}
    >
      {/* Map */}
      <div className="relative flex-1 min-h-0">
        <div ref={mapContainer} className="w-full h-full" style={{ minHeight: "300px" }} />

        {/* Floating legend bottom-left */}
        <div className="absolute bottom-3 left-3 flex flex-col gap-1 pointer-events-none"
          style={{ background: "rgba(10,14,26,0.85)", borderRadius: "8px", padding: "8px 10px", border: "1px solid oklch(0.20 0.015 260)" }}>
          {Object.entries(EVENT_COLORS).filter(([k]) => k !== "default").slice(0, 4).map(([, v]) => (
            <div key={v.label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: v.fill }} />
              <span style={{ fontSize: "10px", color: "#8899bb" }}>{v.label}</span>
            </div>
          ))}
        </div>

        {/* Floating status top-right */}
        <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-none"
          style={{ background: "rgba(10,14,26,0.85)", borderRadius: "8px", padding: "5px 10px", border: "1px solid oklch(0.20 0.015 260)" }}>
          {eventCount > 0 && (
            <span style={{ fontSize: "11px", color: "oklch(0.75 0.18 15)", fontWeight: 600 }}>
              {eventCount} events
            </span>
          )}
          {lastUpdated && (
            <span style={{ fontSize: "10px", color: "#8899bb" }}>
              {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button onClick={() => refetch()} disabled={isLoading}
            style={{ pointerEvents: "all", background: "transparent", border: "none", cursor: "pointer", color: "#8899bb", padding: 0 }}
            title="Refresh events">
            {isLoading ? <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} /> : <RefreshCw style={{ width: 12, height: 12 }} />}
          </button>
        </div>

        {(isLoading || !mapReady) && !mapError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2"
            style={{ background: "rgba(10,14,26,0.85)" }}>
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "oklch(0.65 0.18 15)" }} />
            <span className="text-xs text-muted-foreground">
              {!mapReady ? "Initializing map..." : "Loading conflict events..."}
            </span>
          </div>
        )}

        {(mapError || error) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2"
            style={{ background: "rgba(10,14,26,0.9)" }}>
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <span className="text-xs text-muted-foreground text-center px-4">
              {mapError ?? "Failed to load conflict events"}
            </span>
            <button onClick={() => refetch()}
              className="text-xs px-3 py-1 rounded mt-1"
              style={{ background: "oklch(0.65 0.18 15 / 0.2)", color: "oklch(0.75 0.18 15)", border: "1px solid oklch(0.65 0.18 15 / 0.4)" }}>
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
