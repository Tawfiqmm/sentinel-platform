import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { toast } from "sonner";

// ─── Animated background grid ─────────────────────────────────────────────────
function GridBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Dark base */}
      <div className="absolute inset-0" style={{ background: "oklch(0.07 0.01 260)" }} />
      {/* Grid lines */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.06]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="oklch(0.7 0.1 250)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
      {/* Radial glow center */}
      <div
        className="absolute"
        style={{
          top: "30%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "800px",
          height: "500px",
          background: "radial-gradient(ellipse, oklch(0.25 0.08 250 / 0.25) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />
      {/* Bottom fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-64"
        style={{ background: "linear-gradient(to top, oklch(0.07 0.01 260), transparent)" }}
      />
    </div>
  );
}

// ─── Feature pill ──────────────────────────────────────────────────────────────
function FeaturePill({ label }: { label: string }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium tracking-wide uppercase"
      style={{
        background: "oklch(0.18 0.04 250 / 0.8)",
        color: "oklch(0.65 0.15 250)",
        border: "1px solid oklch(0.3 0.06 250 / 0.5)",
      }}
    >
      {label}
    </span>
  );
}

// ─── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div
      className="flex flex-col items-center px-6 py-4"
      style={{
        background: "oklch(0.11 0.015 260 / 0.6)",
        border: "1px solid oklch(0.22 0.03 260 / 0.5)",
        borderRadius: "12px",
        backdropFilter: "blur(8px)",
      }}
    >
      <span className="text-2xl font-bold" style={{ color: "oklch(0.85 0.12 250)" }}>{value}</span>
      <span className="text-[11px] mt-0.5" style={{ color: "oklch(0.45 0.02 260)" }}>{label}</span>
    </div>
  );
}

// ─── Main Landing component ────────────────────────────────────────────────────
export default function Landing() {
  const [email, setEmail] = useState("");
  const [, setLocation] = useLocation();
  const { isAuthenticated, loading: authLoading } = useAuth();

  // Redirect to dashboard if already logged in
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      setLocation("/");
    }
  }, [isAuthenticated, authLoading, setLocation]);

  const utils = trpc.useUtils();
  const emailLogin = trpc.auth.emailLogin.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success("Access granted. Welcome to Sentinel.");
      setLocation("/");
    },
    onError: (err) => {
      toast.error(err.message || "Access denied. Email not recognised.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;
    emailLogin.mutate({ email: trimmed });
  };

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "oklch(0.07 0.01 260)" }}
    >
      <GridBackground />

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div
        className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-4 z-10"
        style={{ borderBottom: "1px solid oklch(0.15 0.01 260 / 0.5)" }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: "oklch(0.55 0.18 250)" }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="2.5" fill="white" />
              <path d="M7 1v2M7 11v2M1 7h2M11 7h2M3.22 3.22l1.41 1.41M9.37 9.37l1.41 1.41M3.22 10.78l1.41-1.41M9.37 4.63l1.41-1.41" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-sm font-bold tracking-widest uppercase" style={{ color: "oklch(0.75 0.05 260)", letterSpacing: "0.15em" }}>
            SENTINEL
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#34d399" }} />
          <span className="text-[11px]" style={{ color: "oklch(0.45 0.02 260)" }}>Live Intelligence Feed</span>
        </div>
      </div>

      {/* ── Hero content ────────────────────────────────────────────────────── */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl mx-auto px-6">
        {/* Badge */}
        <div
          className="mb-6 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-medium"
          style={{
            background: "oklch(0.15 0.04 250 / 0.8)",
            border: "1px solid oklch(0.3 0.08 250 / 0.6)",
            color: "oklch(0.65 0.15 250)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: "oklch(0.65 0.18 250)" }} />
          Geopolitical Intelligence Platform
        </div>

        {/* Title */}
        <h1
          className="text-5xl font-black tracking-tight leading-none mb-4"
          style={{ color: "oklch(0.92 0.03 260)" }}
        >
          Situational
          <br />
          <span style={{ color: "oklch(0.65 0.18 250)" }}>Awareness</span>
          <br />
          at a Glance
        </h1>

        {/* Subtitle */}
        <p
          className="text-base leading-relaxed mb-8 max-w-lg"
          style={{ color: "oklch(0.45 0.02 260)" }}
        >
          Live conflict mapping, real-time market intelligence, and curated news
          feeds — unified in a single professional dashboard for analysts and
          decision-makers.
        </p>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {["Live Conflict Map", "Market Prices", "News Feeds", "X Social Signals", "ACLED Data"].map(f => (
            <FeaturePill key={f} label={f} />
          ))}
        </div>

        {/* Email login form */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm"
        >
          <div
            className="flex flex-col gap-3 p-4 rounded-2xl"
            style={{
              background: "oklch(0.11 0.015 260 / 0.8)",
              border: "1px solid oklch(0.22 0.03 260 / 0.6)",
              backdropFilter: "blur(12px)",
            }}
          >
            <label
              className="text-[11px] font-medium text-left tracking-wide uppercase"
              style={{ color: "oklch(0.45 0.02 260)" }}
            >
              Enter your email to access the dashboard
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="analyst@organisation.com"
              required
              disabled={emailLogin.isPending}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none transition-all"
              style={{
                background: "oklch(0.08 0.008 260)",
                border: "1px solid oklch(0.22 0.03 260 / 0.6)",
                color: "oklch(0.85 0.03 260)",
                caretColor: "oklch(0.65 0.18 250)",
              }}
              onFocus={e => { e.target.style.borderColor = "oklch(0.55 0.18 250)"; }}
              onBlur={e => { e.target.style.borderColor = "oklch(0.22 0.03 260 / 0.6)"; }}
            />
            <button
              type="submit"
              disabled={emailLogin.isPending || !email.trim()}
              className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={{
                background: emailLogin.isPending || !email.trim()
                  ? "oklch(0.25 0.04 250)"
                  : "oklch(0.55 0.18 250)",
                color: emailLogin.isPending || !email.trim()
                  ? "oklch(0.45 0.02 260)"
                  : "white",
                cursor: emailLogin.isPending || !email.trim() ? "not-allowed" : "pointer",
              }}
            >
              {emailLogin.isPending ? "Verifying..." : "Access Dashboard"}
            </button>
          </div>
          <p
            className="mt-3 text-[11px] text-center"
            style={{ color: "oklch(0.35 0.01 260)" }}
          >
            Access is restricted to approved users. Contact your administrator to request access.
          </p>
        </form>
      </div>

      {/* ── Stats row ───────────────────────────────────────────────────────── */}
      <div className="relative z-10 flex items-center gap-4 mt-14">
        <StatCard value="24/7" label="Live Monitoring" />
        <StatCard value="150+" label="Conflict Zones" />
        <StatCard value="5" label="Asset Classes" />
        <StatCard value="Real-time" label="News Feeds" />
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <div
        className="absolute bottom-0 left-0 right-0 flex items-center justify-center py-4 z-10"
        style={{ borderTop: "1px solid oklch(0.13 0.01 260 / 0.5)" }}
      >
        <span className="text-[11px]" style={{ color: "oklch(0.3 0.01 260)" }}>
          Sentinel — Geopolitical Intelligence Platform
        </span>
      </div>
    </div>
  );
}
