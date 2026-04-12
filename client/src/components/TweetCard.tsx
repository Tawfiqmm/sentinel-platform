import { Heart, MessageCircle, Repeat2, ExternalLink, Eye } from "lucide-react";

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
      {/* Header row */}
      <div className="flex items-start gap-2 mb-1.5">
        {/* Avatar */}
        {tweet.profileImageUrl ? (
          <img
            src={tweet.profileImageUrl}
            alt={tweet.displayName ?? tweet.username}
            className="rounded-full object-cover flex-shrink-0"
            style={{ width: "24px", height: "24px", border: "1px solid #1e2d40" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <div
            className="flex items-center justify-center flex-shrink-0 rounded-full"
            style={{ width: "24px", height: "24px", background: "linear-gradient(135deg, #4a9eff 0%, #1a6fcc 100%)", fontSize: "9px", fontWeight: 700, color: "#fff", fontFamily: "'Inter', sans-serif" }}
          >
            {initials}
          </div>
        )}

        {/* Name / handle / time */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 flex-wrap">
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", fontWeight: 600, color: "#c8d8e8" }} className="truncate leading-tight">
              {tweet.displayName ?? tweet.username}
            </span>
            {tweet.isFlagged && (
              <span
                title="Flagged as high-signal"
                style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#4a9eff", display: "inline-block", flexShrink: 0 }}
              />
            )}
            <span style={{ color: "#3d5269", fontSize: "10px" }}>·</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#3d5269", flexShrink: 0 }}>
              {timeAgo(tweet.createdAt)}
            </span>
          </div>
          <span style={{ fontFamily: "'Inter', sans-serif", fontSize: "10px", color: "#3d5269" }}>@{tweet.username}</span>
        </div>

        <ExternalLink className="flex-shrink-0 mt-0.5" style={{ width: "11px", height: "11px", color: "#1e2d40" }} />
      </div>

      {/* Tweet body */}
      <p
        className="line-clamp-4 mb-2"
        style={{ fontFamily: "'Inter', sans-serif", fontSize: "11px", lineHeight: "1.55", color: "#7a95b0" }}
      >
        {cleanText || tweet.text}
      </p>

      {/* Engagement row */}
      <div className="flex items-center gap-3" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "10px", color: "#3d5269" }}>
        <span className="flex items-center gap-1 transition-colors group-hover:text-red-400">
          <Heart style={{ width: "10px", height: "10px" }} />
          {formatCount(tweet.likeCount)}
        </span>
        <span className="flex items-center gap-1 transition-colors group-hover:text-green-400">
          <Repeat2 style={{ width: "10px", height: "10px" }} />
          {formatCount(tweet.retweetCount)}
        </span>
        <span className="flex items-center gap-1 transition-colors group-hover:text-sky-400">
          <MessageCircle style={{ width: "10px", height: "10px" }} />
          {formatCount(tweet.replyCount)}
        </span>
        {tweet.impressionCount > 0 && (
          <span className="flex items-center gap-1 ml-auto">
            <Eye style={{ width: "10px", height: "10px" }} />
            {formatCount(tweet.impressionCount)}
          </span>
        )}
      </div>
    </a>
  );
}
