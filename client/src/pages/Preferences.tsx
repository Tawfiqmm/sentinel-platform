import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Link } from "wouter";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Save } from "lucide-react";
import { cn } from "@/lib/utils";

// 8 topics per Developer Brief §8.1
const TOPIC_OPTIONS = [
  { id: "middle_east",     label: "Middle East",       description: "Conflict, diplomacy, and energy news from the region" },
  { id: "iran_gulf",       label: "Iran & Gulf",        description: "IRGC activity, Gulf state relations, Hormuz watch" },
  { id: "russia_ukraine",  label: "Russia-Ukraine",     description: "War updates, sanctions, and diplomatic developments" },
  { id: "china_taiwan",    label: "China-Taiwan",       description: "Cross-strait tensions, PLA activity, US posture" },
  { id: "energy_hormuz",   label: "Energy & Hormuz",    description: "Oil, gas, shipping lanes, and energy infrastructure" },
  { id: "gcc_markets",     label: "GCC Markets",        description: "Saudi, UAE, Qatar equities and sovereign funds" },
  { id: "global_macro",    label: "Global Macro",       description: "Fed, inflation, dollar, and global risk sentiment" },
  { id: "emerging_markets", label: "Emerging Markets",  description: "EM equities, currencies, and political risk" },
] as const;

// 4 frequency options per Developer Brief §8.1
const FREQUENCY_OPTIONS = [
  { id: "daily",        label: "Daily",          description: "Every day at 07:00 UTC" },
  { id: "twice_weekly", label: "Twice Weekly",   description: "Monday and Thursday" },
  { id: "weekly",       label: "Weekly",         description: "Monday only" },
  { id: "off",          label: "Off",            description: "No email briefs" },
] as const;

type FrequencyId = "daily" | "twice_weekly" | "weekly" | "off";

export default function Preferences() {
  const { user } = useAuth();
  const { data: prefs, isLoading: prefsLoading } = trpc.newsletter.getPrefs.useQuery(
    undefined, { enabled: !!user }
  );
  const saveMutation = trpc.newsletter.savePrefs.useMutation({
    onSuccess: () => toast.success("Preferences saved"),
    onError: () => toast.error("Failed to save preferences"),
  });
  const unsubMutation = trpc.newsletter.unsubscribe.useMutation({
    onSuccess: () => {
      toast.success("Unsubscribed from all newsletters");
      setTopics([]);
      setFrequency("off");
    },
    onError: () => toast.error("Failed to unsubscribe"),
  });

  const [topics, setTopics] = useState<string[]>([]);
  const [frequency, setFrequency] = useState<FrequencyId>("off");

  useEffect(() => {
    if (prefs) {
      setTopics(prefs.topics ?? []);
      setFrequency((prefs.frequency as FrequencyId) ?? "off");
    }
  }, [prefs]);

  const toggleTopic = (id: string) => {
    setTopics(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
  };

  const handleSave = () => {
    saveMutation.mutate({ topics, frequency });
  };

  if (!user && !prefsLoading) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: "#07090d" }}>
        <p className="text-sm text-muted-foreground">Please log in to manage preferences.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#07090d" }}>

      {/* Top bar — matches dashboard nav bar height */}
      <div
        className="flex items-center gap-3 px-4 shrink-0"
        style={{ height: "42px", background: "#0c1117", borderBottom: "1px solid #1e2d40" }}
      >
        <Link href="/">
          <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </button>
        </Link>
        <div className="flex-1" />
        <span className="font-mono text-[10px] text-muted-foreground tracking-widest uppercase">Newsletter Preferences</span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">

          {/* Account summary */}
          {user && (
            <div className="rounded border px-4 py-3 flex items-center gap-3" style={{ background: "#0c1117", borderColor: "#1e2d40" }}>
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                style={{ background: "#1a2333", color: "#4a9eff", fontFamily: "'JetBrains Mono', monospace" }}
              >
                {(user.name ?? user.email ?? "U").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: "#f0f4f8" }}>{user.name ?? "Analyst"}</p>
                <p className="text-[11px]" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>{user.email ?? ""}</p>
              </div>
            </div>
          )}

          {/* Newsletter Topics */}
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold" style={{ fontFamily: "'Syne', sans-serif", color: "#f0f4f8" }}>Newsletter Topics</h2>
              <p className="text-xs mt-0.5" style={{ color: "#7a95b0" }}>Select the intelligence areas you want included in your brief. All off by default.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TOPIC_OPTIONS.map(topic => {
                const active = topics.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    onClick={() => toggleTopic(topic.id)}
                    className={cn(
                      "text-left rounded border px-3 py-2.5 transition-all cursor-pointer",
                      active
                        ? "border-[#4a9eff]/60"
                        : "border-[#1e2d40] hover:border-[#253347]"
                    )}
                    style={{
                      background: active ? "#0c1a2e" : "#0c1117",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={cn("w-3 h-3 rounded-sm border shrink-0 flex items-center justify-center transition-all")}
                        style={{
                          borderColor: active ? "#4a9eff" : "#253347",
                          background: active ? "#4a9eff" : "transparent",
                        }}
                      >
                        {active && (
                          <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                            <path d="M1 3L3 5L7 1" stroke="#07090d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                      <span className="text-xs font-medium" style={{ color: active ? "#f0f4f8" : "#c8d6e5" }}>{topic.label}</span>
                    </div>
                    <p className="text-[10px] mt-1 ml-5" style={{ color: "#7a95b0" }}>{topic.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Brief Frequency */}
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold" style={{ fontFamily: "'Syne', sans-serif", color: "#f0f4f8" }}>Brief Frequency</h2>
              <p className="text-xs mt-0.5" style={{ color: "#7a95b0" }}>How often you receive intelligence briefs by email.</p>
            </div>
            <div className="space-y-2">
              {FREQUENCY_OPTIONS.map(freq => {
                const active = frequency === freq.id;
                return (
                  <button
                    key={freq.id}
                    onClick={() => setFrequency(freq.id as FrequencyId)}
                    className={cn(
                      "w-full text-left rounded border px-3 py-2.5 flex items-center gap-3 transition-all cursor-pointer",
                      active ? "border-[#4a9eff]/60" : "border-[#1e2d40] hover:border-[#253347]"
                    )}
                    style={{ background: active ? "#0c1a2e" : "#0c1117" }}
                  >
                    <div
                      className="w-3.5 h-3.5 rounded-full border-2 shrink-0 flex items-center justify-center transition-all"
                      style={{ borderColor: active ? "#4a9eff" : "#253347" }}
                    >
                      {active && <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#4a9eff" }} />}
                    </div>
                    <div>
                      <span className="text-xs font-medium" style={{ color: active ? "#f0f4f8" : "#c8d6e5" }}>{freq.label}</span>
                      <span className="text-[10px] ml-2" style={{ color: "#7a95b0", fontFamily: "'JetBrains Mono', monospace" }}>{freq.description}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Actions */}
          <section className="space-y-3 pb-8">
            <button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className="w-full flex items-center justify-center gap-2 rounded py-2.5 text-sm font-semibold transition-all disabled:opacity-50"
              style={{ background: "#4a9eff", color: "#07090d" }}
            >
              {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Preferences
            </button>
            <div className="text-center">
              <button
                onClick={() => unsubMutation.mutate()}
                disabled={unsubMutation.isPending}
                className="text-xs transition-colors disabled:opacity-50"
                style={{ color: "#7a95b0" }}
                onMouseEnter={e => (e.currentTarget.style.color = "#ff5555")}
                onMouseLeave={e => (e.currentTarget.style.color = "#7a95b0")}
              >
                {unsubMutation.isPending ? "Unsubscribing..." : "Unsubscribe from all"}
              </button>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
