import type { XAccount } from "../../../drizzle/schema";
import { trpc } from "@/lib/trpc";
import { Power, ExternalLink, RefreshCw, Loader2 } from "lucide-react";
import XLogo from "@/components/XLogo";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import TweetCard from "./TweetCard";

interface XTimelineCardProps {
  account: XAccount;
  /** All tweets fetched globally — filtered here by username */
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

export default function XTimelineCard({ account, tweets, isLoading, stancePill }: XTimelineCardProps) {
  const utils = trpc.useUtils();

  const toggleActive = trpc.xAccounts.toggleActive.useMutation({
    onSuccess: () => utils.xAccounts.list.invalidate(),
    onError: () => toast.error("Failed to update account"),
  });

  const isOff = !account.isActive;

  // Filter tweets for this account
  const accountTweets = tweets.filter(
    t => t.username.toLowerCase() === account.username.toLowerCase()
  );

  return (
    <div className={cn(
      "relative flex flex-col overflow-hidden transition-all duration-300 h-full",
      isOff ? "opacity-50" : "channel-card-active"
    )} style={{ background: "oklch(0.12 0.01 260)" }}>

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/30 shrink-0"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <XLogo className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-[11px] font-semibold text-foreground truncate">
              {account.displayName || `@${account.username}`}
            </p>
            {stancePill}
          </div>
          <p className="text-[10px] text-muted-foreground">@{account.username}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {/* Refresh */}
          <button
            onClick={() => utils.tweets.list.invalidate()}
            className="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors"
            title="Refresh tweets">
            <RefreshCw className="w-3 h-3" />
          </button>
          {/* Open on X */}
          <a
            href={`https://x.com/${account.username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-0.5 rounded text-muted-foreground hover:text-sky-400 transition-colors"
            title="Open on X">
            <ExternalLink className="w-3 h-3" />
          </a>
          {/* Power toggle */}
          <button
            onClick={() => toggleActive.mutate({ id: account.id, isActive: !account.isActive })}
            className={cn("p-0.5 rounded transition-colors",
              isOff ? "text-muted-foreground hover:text-green-400" : "text-foreground hover:text-destructive")}>
            <Power className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto" style={{ minHeight: 0 }}>
        {isOff ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <Power className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Off</span>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <Loader2 className="w-5 h-5 text-sky-400 animate-spin" />
            <span className="text-xs text-muted-foreground">Loading tweets…</span>
          </div>
        ) : accountTweets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 p-4">
            <XLogo className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground text-center">No tweets yet</span>
            <a
              href={`https://x.com/${account.username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-sky-400 hover:underline">
              View on X →
            </a>
          </div>
        ) : (
          <div className="divide-y divide-border/20">
            {accountTweets.map(tweet => (
              <div key={tweet.tweetId} className="px-3 py-2.5">
                <TweetCard tweet={tweet} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
