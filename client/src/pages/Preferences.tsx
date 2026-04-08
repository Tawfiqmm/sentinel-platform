import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Bell, Mail, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const TOPIC_OPTIONS = [
  { id: "world",    label: "World Events",     description: "Major geopolitical events and international news" },
  { id: "mideast",  label: "Middle East",       description: "Conflict, diplomacy, and energy news from the region" },
  { id: "ukraine",  label: "Ukraine / Russia",  description: "War updates, sanctions, and diplomatic developments" },
  { id: "business", label: "Business & Markets", description: "Financial markets, commodities, and economic indicators" },
  { id: "intel",    label: "Intelligence Briefs", description: "STRATEGOS scenario updates and trip-wire alerts" },
] as const;

const FREQUENCY_OPTIONS = [
  { id: "realtime", label: "Real-time",  description: "Immediate alerts for high-priority events" },
  { id: "daily",    label: "Daily Digest", description: "One summary email per day at 07:00 UTC" },
  { id: "weekly",   label: "Weekly Brief", description: "Comprehensive weekly analysis every Monday" },
] as const;

export default function Preferences() {
  const { user } = useAuth();
  const authLoading = false;
  const { data: prefs, isLoading: prefsLoading } = trpc.newsletter.getPrefs.useQuery(
    undefined, { enabled: !!user }
  );
  const saveMutation = trpc.newsletter.subscribe.useMutation({
    onSuccess: () => toast.success("Preferences saved"),
    onError: () => toast.error("Failed to save preferences"),
  });
  const unsubMutation = trpc.newsletter.unsubscribe.useMutation({
    onSuccess: () => { toast.success("Unsubscribed from all newsletters"); setTopics([]); setFrequency("daily"); },
    onError: () => toast.error("Failed to unsubscribe"),
  });

  const [topics, setTopics] = useState<string[]>(["world", "mideast", "intel"]);
  const [frequency, setFrequency] = useState<string>("daily");

  useEffect(() => {
    if (prefs) {
      setTopics(prefs.topics ?? ["world", "mideast", "intel"]);
      setFrequency(prefs.frequency ?? "daily");
    }
  }, [prefs]);

  const toggleTopic = (id: string) => {
    setTopics(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
  };

  const handleSave = () => {
    saveMutation.mutate({ topics, frequency: frequency as "daily" | "weekly" | "breaking" | "realtime", isActive: true });
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: "oklch(0.08 0.008 260)" }}>
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: "oklch(0.08 0.008 260)" }}>
        <p className="text-sm text-muted-foreground">Please log in to manage preferences.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.008 260)" }}>
      {/* Top bar */}
      <div
        className="flex items-center gap-3 px-4 shrink-0"
        style={{ height: "52px", background: "oklch(0.10 0.01 260)", borderBottom: "1px solid oklch(0.20 0.015 260)" }}
      >
        <Link href="/">
          <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sentinel
          </button>
        </Link>
        <div className="w-px h-4 shrink-0" style={{ background: "oklch(0.20 0.015 260)" }} />
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4" style={{ color: "oklch(0.65 0.18 250)" }} />
          <span className="text-sm font-bold text-foreground">Newsletter Preferences</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex justify-center px-4 py-8">
        <div className="w-full max-w-xl space-y-6">

          {/* Account info */}
          <div
            className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{ background: "oklch(0.10 0.01 260)", border: "1px solid oklch(0.20 0.015 260)" }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold text-white"
              style={{ background: "oklch(0.55 0.18 250)" }}
            >
              {(user.name ?? user.email ?? "U")[0].toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">{user.name ?? "User"}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Newsletter active</span>
            </div>
          </div>

          {/* Topics */}
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-bold text-foreground mb-0.5">Topics</h2>
              <p className="text-xs text-muted-foreground">Choose which topics you want to receive updates for.</p>
            </div>
            <div className="space-y-2">
              {TOPIC_OPTIONS.map(t => {
                const active = topics.includes(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleTopic(t.id)}
                    className="w-full flex items-start gap-3 px-4 py-3 rounded-xl text-left transition-all"
                    style={{
                      background: active ? "oklch(0.55 0.18 250 / 0.1)" : "oklch(0.10 0.01 260)",
                      border: `1px solid ${active ? "oklch(0.55 0.18 250 / 0.4)" : "oklch(0.20 0.015 260)"}`,
                    }}
                  >
                    <div
                      className="w-4 h-4 rounded shrink-0 mt-0.5 flex items-center justify-center"
                      style={{
                        background: active ? "oklch(0.65 0.18 250)" : "transparent",
                        border: `1.5px solid ${active ? "oklch(0.65 0.18 250)" : "oklch(0.30 0.015 260)"}`,
                      }}
                    >
                      {active && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">{t.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{t.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frequency */}
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-bold text-foreground mb-0.5">Frequency</h2>
              <p className="text-xs text-muted-foreground">How often do you want to receive newsletters?</p>
            </div>
            <div className="space-y-2">
              {FREQUENCY_OPTIONS.map(f => {
                const active = frequency === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFrequency(f.id)}
                    className="w-full flex items-start gap-3 px-4 py-3 rounded-xl text-left transition-all"
                    style={{
                      background: active ? "oklch(0.55 0.18 250 / 0.1)" : "oklch(0.10 0.01 260)",
                      border: `1px solid ${active ? "oklch(0.55 0.18 250 / 0.4)" : "oklch(0.20 0.015 260)"}`,
                    }}
                  >
                    <div
                      className="w-4 h-4 rounded-full shrink-0 mt-0.5 flex items-center justify-center"
                      style={{
                        background: active ? "oklch(0.65 0.18 250)" : "transparent",
                        border: `1.5px solid ${active ? "oklch(0.65 0.18 250)" : "oklch(0.30 0.015 260)"}`,
                      }}
                    >
                      {active && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">{f.label}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{f.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
              style={{ background: "oklch(0.55 0.18 250)" }}
            >
              {saveMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Preferences
            </button>
            <button
              onClick={() => unsubMutation.mutate()}
              disabled={unsubMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              style={{ background: "oklch(0.11 0.01 260)", border: "1px solid oklch(0.22 0.015 260)", color: "#f87171" }}
            >
              {unsubMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              Unsubscribe All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
