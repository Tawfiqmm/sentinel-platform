import { Heart, MessageCircle, Repeat2, ExternalLink, TrendingUp } from "lucide-react";

interface Tweet {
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
}

interface TweetCardProps {
  tweet: Tweet;
}

function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

// Clean up t.co links and extract display text
function cleanTweetText(text: string): string {
  return text.replace(/https:\/\/t\.co\/\S+/g, "").trim();
}

export default function TweetCard({ tweet }: TweetCardProps) {
  const initials = (tweet.displayName ?? tweet.username).slice(0, 2).toUpperCase();
  const cleanText = cleanTweetText(tweet.text);

  return (
    <a
      href={tweet.tweetUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="tweet-card group block"
    >
      {/* Header */}
      <div className="flex items-start gap-2.5 mb-2">
        {tweet.profileImageUrl ? (
          <img
            src={tweet.profileImageUrl}
            alt={tweet.displayName ?? tweet.username}
            className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-white/10"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
            {initials}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-white font-semibold text-xs truncate leading-tight">
              {tweet.displayName ?? tweet.username}
            </span>
            <span className="text-white/40 text-xs">·</span>
            <span className="text-white/40 text-xs flex-shrink-0">
              {timeAgo(tweet.createdAt)}
            </span>
          </div>
          <span className="text-white/40 text-xs">@{tweet.username}</span>
        </div>
        <ExternalLink className="w-3 h-3 text-white/20 group-hover:text-sky-400 transition-colors flex-shrink-0 mt-0.5" />
      </div>

      {/* Tweet text */}
      <p className="text-white/85 text-xs leading-relaxed mb-2.5 line-clamp-4">
        {cleanText || tweet.text}
      </p>

      {/* Metrics */}
      <div className="flex items-center gap-3 text-white/35 text-xs">
        <span className="flex items-center gap-1 hover:text-red-400 transition-colors">
          <Heart className="w-3 h-3" />
          {formatCount(tweet.likeCount)}
        </span>
        <span className="flex items-center gap-1 hover:text-green-400 transition-colors">
          <Repeat2 className="w-3 h-3" />
          {formatCount(tweet.retweetCount)}
        </span>
        <span className="flex items-center gap-1 hover:text-sky-400 transition-colors">
          <MessageCircle className="w-3 h-3" />
          {formatCount(tweet.replyCount)}
        </span>
        {tweet.impressionCount > 0 && (
          <span className="flex items-center gap-1 ml-auto">
            <TrendingUp className="w-3 h-3" />
            {formatCount(tweet.impressionCount)}
          </span>
        )}
      </div>
    </a>
  );
}
