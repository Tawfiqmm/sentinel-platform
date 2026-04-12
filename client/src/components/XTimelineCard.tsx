import type { XAccount } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { Power, ExternalLink, RefreshCw, Loader2 } from "lucide-react";
import XLogo from "@/components/XLogo";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import TweetCard from "./TweetCard";

interface XTimelineCardProps {
  account: XAccount;
  tweets: Array<{
    id: number;
    tweetId: string;
    username: string;
    displayName?: string | null;
    profileImageUrl?: string | null;
    text: string;
    createdAt: Date | string;
    likeCount: number;
    retweetCount: number;
    replyCount: number;
    impressionCount: number;
    mediaUrl?: string | null;
    tweetUrl: string;
    fetchedAt: Date | string;
    isFlagged?: boolean;
    sourceTier?: string;
  }>;
  isLoading: boolean;
  stancePill?: React.ReactNode;
}

/** Stance badge colour mapping per spec §5.3 */
function stanceBadgeStyle(stance: string | null | undefined): { bg: string; text: string; label: string } | null {
  switch (stance) {
    case "pro_escalation":  return { bg: "rgba(255,85,85,0.15)",  text: "#ff5555", label: "PRO-ESC" };
    case "anti_escalation": return { bg: "rgba(52,211,153,0.15)", text: "#34d399", label: "ANTI-ESC" };
    case "neutral":         return { bg: "rgba(74,158,255,0.12)", text: "#4a9eff", label: "NEUTRAL" };
    case "state_aligned":   return { bg: "rgba(251,191,36,0.15)", text: "#fbbf24", label: "STATE" };
    case "opposition":      return { bg: "rgba(167,139,250,0.15)",text: "#a78bfa", label: "OPPOS" };
    default: return null;
  }
}

export default function XTimelineCard({ account, tweets, isLoading, stancePill }: XTimelineCardProps) {
  const utils = trpc.useUtils();

  const toggleActive = trpc.xAccounts.toggleActive.useMutation({
    onSuccess: () => utils.xAccounts.list.invalidate(),
    onError: () => toast.error("Failed to update account"),
  });

  const isOff = !account.isActive;

  const accountTweets = tweets.filter(
    t => t.username.toLowerCase() === account.username.toLowerCase()
  );

  // Compute stance badge from account.stance if no external stancePill provided
  const stanceStyle = stanceBadgeStyle((account as XAccount & { stance?: string | null }).stance);

  return (
    <div
      className={cn("relative flex flex-col overflow-hidden transition-all duration-300 h-full")}
      style={{ background: "#0d1219" }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 shrink-0"
        style={{ padding: "6px 10px", borderBottom: "1px solid #1e2d40", background: "#0a0e14" }}
      >
        <XLogo className="shrink-0 w-3 h-3 text-sky-400" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <p
              className="truncate leading-tight"
              style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", fontWeight: 600, color: "#c8d8e8" }}
            >
              {account.displayName || `@${account.username}`}
            </p>

            {/* Stance badge — prefer external stancePill prop, fall back to computed */}
            {stancePill ?? (stanceStyle && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "8px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.3px",
                  color: stanceStyle.text,
                  background: stanceStyle.bg,
                  border: `1px solid ${stanceStyle.text}33`,
                  padding: "1px 5px",
                  borderRadius: "2px",
                  flexShrink: 0,
                }}
              >
                {stanceStyle.label}
              </span>
            ))}
          </div>
          <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#3d5269" }}>
            @{account.username}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Refresh */}
          <button
            onClick={() => utils.tweets.list.invalidate()}
            className="p-0.5 rounded transition-colors cursor-pointer"
            style={{ color: "#3d5269" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#7a95b0"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
            title="Refresh tweets"
          >
            <RefreshCw style={{ width: "11px", height: "11px" }} />
          </button>
          {/* Open on X */}
          <a
            href={`https://x.com/${account.username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-0.5 rounded transition-colors"
            style={{ color: "#3d5269" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#4a9eff"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
            title="Open on X"
          >
            <ExternalLink style={{ width: "11px", height: "11px" }} />
          </a>
          {/* Power toggle */}
          <button
            onClick={() => toggleActive.mutate({ id: account.id, isActive: !account.isActive })}
            className="p-0.5 rounded transition-colors cursor-pointer"
            style={{ color: "#3d5269" }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = isOff ? "#34d399" : "#ff5555"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#3d5269"; }}
          >
            <Power style={{ width: "11px", height: "11px" }} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto" style={{ minHeight: 0, opacity: isOff ? 0.4 : 1 }}>
        {isOff ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <Power style={{ width: "16px", height: "16px", color: "#3d5269" }} />
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#3d5269" }}>Off</span>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <Loader2 style={{ width: "16px", height: "16px", color: "#4a9eff" }} className="animate-spin" />
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#3d5269" }}>Loading tweets…</span>
          </div>
        ) : accountTweets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <XLogo className="w-4 h-4 text-muted-foreground" />
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", color: "#3d5269", textAlign: "center" }}>No tweets yet</span>
            <a
              href={`https://x.com/${account.username}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#4a9eff", textDecoration: "underline" }}
            >
              View on X →
            </a>
          </div>
        ) : (
          <div>
            {accountTweets.map(tweet => (
              <div
                key={tweet.tweetId}
                style={{ padding: "10px 12px", borderBottom: "1px solid #0d1219" }}
              >
                <TweetCard tweet={tweet} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
