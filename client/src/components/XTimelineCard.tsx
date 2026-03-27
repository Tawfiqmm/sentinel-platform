import type { XAccount } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { useEffect, useRef } from "react";
import { Power, Twitter } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface XTimelineCardProps {
  account: XAccount;
}

declare global {
  interface Window {
    twttr?: {
      widgets: {
        load: (el?: HTMLElement) => void;
        createTimeline: (
          dataSource: { sourceType: string; screenName: string },
          targetEl: HTMLElement,
          options?: Record<string, unknown>
        ) => Promise<HTMLElement>;
      };
    };
  }
}

// Load Twitter widget script once
let twitterScriptLoaded = false;
function loadTwitterScript(): Promise<void> {
  if (twitterScriptLoaded || window.twttr) return Promise.resolve();
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://platform.twitter.com/widgets.js";
    script.async = true;
    script.charset = "utf-8";
    script.onload = () => { twitterScriptLoaded = true; resolve(); };
    document.head.appendChild(script);
  });
}

export default function XTimelineCard({ account }: XTimelineCardProps) {
  const utils = trpc.useUtils();
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLElement | null>(null);

  const toggleActive = trpc.xAccounts.toggleActive.useMutation({
    onSuccess: () => utils.xAccounts.list.invalidate(),
    onError: () => toast.error("Failed to update account"),
  });

  const isOff = !account.isActive;

  useEffect(() => {
    if (isOff || !containerRef.current) return;
    const el = containerRef.current;

    async function buildWidget() {
      // Clear previous widget
      if (widgetRef.current && el.contains(widgetRef.current)) {
        el.removeChild(widgetRef.current);
        widgetRef.current = null;
      }
      el.innerHTML = "";

      await loadTwitterScript();

      if (!window.twttr) return;

      try {
        const widget = await window.twttr.widgets.createTimeline(
          { sourceType: "profile", screenName: account.username },
          el,
          {
            theme: "dark",
            chrome: "noheader nofooter noborders transparent",
            tweetLimit: 5,
            lang: "en",
            dnt: true,
          }
        );
        widgetRef.current = widget;
      } catch {
        // Twitter widget may fail silently in some environments
        el.innerHTML = `<div class="flex flex-col items-center justify-center h-full gap-2 p-4 text-center">
          <p class="text-xs text-muted-foreground">@${account.username}</p>
          <a href="https://twitter.com/${account.username}" target="_blank" rel="noopener noreferrer"
            class="text-xs text-primary hover:underline">View on X</a>
        </div>`;
      }
    }

    buildWidget();

    return () => {
      if (widgetRef.current && el.contains(widgetRef.current)) {
        el.removeChild(widgetRef.current);
        widgetRef.current = null;
      }
    };
  }, [account.username, account.id, isOff]);

  return (
    <div className={cn(
      "relative flex flex-col rounded-lg overflow-hidden border transition-all duration-300 h-full",
      isOff ? "border-border/20 opacity-50" : "border-border/50 channel-card-active"
    )} style={{ background: "oklch(0.12 0.01 260)" }}>

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/30 shrink-0"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <Twitter className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-foreground truncate">
            {account.displayName || `@${account.username}`}
          </p>
          <p className="text-[10px] text-muted-foreground">@{account.username}</p>
        </div>
        <button
          onClick={() => toggleActive.mutate({ id: account.id, isActive: !account.isActive })}
          className={cn("p-0.5 rounded transition-colors shrink-0",
            isOff ? "text-muted-foreground hover:text-green-400" : "text-foreground hover:text-destructive")}>
          <Power className="w-3 h-3" />
        </button>
      </div>

      {/* Timeline content */}
      <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
        {isOff ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <Power className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Off</span>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="w-full h-full"
            style={{ minHeight: "200px" }}
          />
        )}
      </div>
    </div>
  );
}
