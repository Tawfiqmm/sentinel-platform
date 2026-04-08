import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft, Plus, Pencil, Trash2, Save, X, Loader2,
  ShieldAlert, Tv2, ToggleLeft, ToggleRight, ExternalLink,
  TrendingUp, RefreshCw, Mail, Users, Send, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import XLogo from "@/components/XLogo";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Channel, MarketStream, XAccount } from "../../../drizzle/schema";

function ToggleBtn({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle}
      className={cn("transition-colors", active ? "text-primary" : "text-muted-foreground")}>
      {active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
    </button>
  );
}

function DeleteConfirm({ id, confirmId, onConfirm, onCancel, isPending }: {
  id: number; confirmId: number | null;
  onConfirm: () => void; onCancel: () => void; isPending: boolean;
}) {
  if (confirmId !== id) return null;
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-destructive font-medium">Delete?</span>
      <button onClick={onConfirm} disabled={isPending}
        className="p-1 rounded text-destructive hover:bg-destructive/10 text-xs font-medium">
        {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Yes"}
      </button>
      <button onClick={onCancel} className="p-1 rounded text-muted-foreground hover:text-foreground text-xs">No</button>
    </div>
  );
}

// ─── Channels Tab ──────────────────────────────────────────────────────────────

function ChannelsTab() {
  const utils = trpc.useUtils();
  const { data: channels, isLoading } = trpc.channels.list.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const emptyForm = { title: "", description: "", youtubeUrl: "", position: 1, isActive: true };
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);

  const add = trpc.channels.add.useMutation({
    onSuccess: () => { toast.success("Channel added"); setShowAdd(false); setForm(emptyForm); utils.channels.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const update = trpc.channels.update.useMutation({
    onSuccess: () => { toast.success("Channel updated"); setEditingId(null); utils.channels.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const remove = trpc.channels.remove.useMutation({
    onSuccess: () => { toast.success("Channel removed"); setConfirmDeleteId(null); utils.channels.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const toggle = trpc.channels.toggleActive.useMutation({
    onSuccess: () => utils.channels.list.invalidate(),
    onError: () => toast.error("Failed to update"),
  });

  const startEdit = (c: Channel) => {
    setEditingId(c.id);
    setEditForm({ title: c.title, description: c.description ?? "", youtubeUrl: c.youtubeUrl, position: c.position, isActive: c.isActive });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Manage YouTube news channels shown in Layer 1. Paste any YouTube live stream URL or video ID.</p>
        <Button size="sm" onClick={() => { setShowAdd(s => !s); setForm(emptyForm); }} className="gap-1.5 text-xs">
          {showAdd ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAdd ? "Cancel" : "Add Channel"}
        </Button>
      </div>

      {showAdd && (
        <div className="rounded-xl border border-primary/30 p-4 space-y-3" style={{ background: "oklch(0.13 0.012 260)" }}>
          <h3 className="text-sm font-semibold">New Channel</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Title *</Label>
              <Input placeholder="e.g. Al Jazeera English" value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Position (1–10)</Label>
              <Input type="number" min={1} max={10} value={form.position}
                onChange={e => setForm(f => ({ ...f, position: Number(e.target.value) }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs text-muted-foreground">YouTube URL or Video ID *</Label>
              <Input placeholder="https://youtube.com/watch?v=... or video ID"
                value={form.youtubeUrl} onChange={e => setForm(f => ({ ...f, youtubeUrl: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs text-muted-foreground">Description</Label>
              <Textarea placeholder="Brief description..." value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="text-sm resize-none h-16" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
              Active <ToggleBtn active={form.isActive} onToggle={() => setForm(f => ({ ...f, isActive: !f.isActive }))} />
            </label>
            <Button size="sm"
              onClick={() => add.mutate({ title: form.title, description: form.description || undefined, youtubeUrl: form.youtubeUrl, position: form.position, isActive: form.isActive })}
              disabled={add.isPending || !form.title.trim() || !form.youtubeUrl.trim()}
              className="gap-1.5 text-xs">
              {add.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : (channels ?? []).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
          <Tv2 className="w-8 h-8 opacity-40" />
          <p className="text-sm">No channels yet. Click "Add Channel" to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {(channels ?? []).map(c => (
            <div key={c.id} className={cn("rounded-xl border transition-all", editingId === c.id ? "border-primary/40" : "border-border/40")} style={{ background: "oklch(0.13 0.012 260)" }}>
              {editingId === c.id ? (
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Title</Label>
                      <Input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Position</Label>
                      <Input type="number" min={1} max={10} value={editForm.position}
                        onChange={e => setEditForm(f => ({ ...f, position: Number(e.target.value) }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs text-muted-foreground">YouTube URL</Label>
                      <Input value={editForm.youtubeUrl} onChange={e => setEditForm(f => ({ ...f, youtubeUrl: e.target.value }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs text-muted-foreground">Description</Label>
                      <Textarea value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} className="text-sm resize-none h-16" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
                      Active <ToggleBtn active={editForm.isActive} onToggle={() => setEditForm(f => ({ ...f, isActive: !f.isActive }))} />
                    </label>
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="text-xs gap-1"><X className="w-3 h-3" />Cancel</Button>
                      <Button size="sm"
                        onClick={() => update.mutate({ id: c.id, data: { title: editForm.title, description: editForm.description || undefined, youtubeUrl: editForm.youtubeUrl, position: editForm.position, isActive: editForm.isActive } })}
                        disabled={update.isPending} className="text-xs gap-1">
                        {update.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}Save
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-6 h-6 rounded flex items-center justify-center shrink-0 text-xs font-bold"
                    style={{ background: "oklch(0.65 0.18 250 / 0.2)", color: "oklch(0.75 0.18 250)" }}>{c.position}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate">{c.title}</span>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0",
                        c.isActive ? "bg-green-500/15 text-green-400" : "bg-muted text-muted-foreground")}>
                        {c.isActive ? "Active" : "Off"}
                      </span>
                    </div>
                    <a href={c.youtubeUrl} target="_blank" rel="noopener noreferrer"
                      className="text-[10px] text-primary/60 hover:text-primary flex items-center gap-1 mt-0.5 w-fit">
                      <ExternalLink className="w-2.5 h-2.5" />
                      {c.youtubeUrl.length > 50 ? c.youtubeUrl.slice(0, 50) + "…" : c.youtubeUrl}
                    </a>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => toggle.mutate({ id: c.id, isActive: !c.isActive })}
                      className={cn("p-1.5 rounded transition-colors", c.isActive ? "text-green-400 hover:bg-green-400/10" : "text-muted-foreground hover:bg-secondary")}>
                      {c.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => startEdit(c)} className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === c.id ? (
                      <DeleteConfirm id={c.id} confirmId={confirmDeleteId}
                        onConfirm={() => remove.mutate({ id: c.id })} onCancel={() => setConfirmDeleteId(null)} isPending={remove.isPending} />
                    ) : (
                      <button onClick={() => setConfirmDeleteId(c.id)} className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Markets Tab ───────────────────────────────────────────────────────────────

function MarketsTab() {
  const utils = trpc.useUtils();
  const { data: streams, isLoading } = trpc.marketStreams.list.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const emptyForm = { title: "", description: "", type: "tradingview" as "tradingview" | "youtube", symbol: "", position: 1, isActive: true };
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);

  const add = trpc.marketStreams.add.useMutation({
    onSuccess: () => { toast.success("Stream added"); setShowAdd(false); setForm(emptyForm); utils.marketStreams.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const update = trpc.marketStreams.update.useMutation({
    onSuccess: () => { toast.success("Stream updated"); setEditingId(null); utils.marketStreams.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const remove = trpc.marketStreams.remove.useMutation({
    onSuccess: () => { toast.success("Stream removed"); setConfirmDeleteId(null); utils.marketStreams.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const toggle = trpc.marketStreams.toggleActive.useMutation({
    onSuccess: () => utils.marketStreams.list.invalidate(),
    onError: () => toast.error("Failed to update"),
  });

  const startEdit = (s: MarketStream) => {
    setEditingId(s.id);
    setEditForm({ title: s.title, description: s.description ?? "", type: s.type, symbol: s.symbol, position: s.position, isActive: s.isActive });
  };

  const TypeSelector = ({ value, onChange }: { value: string; onChange: (v: "tradingview" | "youtube") => void }) => (
    <div className="flex gap-2">
      {(["tradingview", "youtube"] as const).map(t => (
        <button key={t} type="button" onClick={() => onChange(t)}
          className={cn("flex-1 py-1.5 text-xs rounded-lg border transition-colors",
            value === t ? "border-primary/60 bg-primary/10 text-primary" : "border-border/40 text-muted-foreground hover:border-border")}>
          {t === "tradingview" ? "TradingView Chart" : "YouTube Stream"}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Add TradingView charts (symbol e.g. <code className="text-emerald-400/80 bg-emerald-400/10 px-1 rounded">FOREXCOM:SPXUSD</code>) or YouTube financial streams.
        </p>
        <Button size="sm" onClick={() => { setShowAdd(s => !s); setForm(emptyForm); }} className="gap-1.5 text-xs">
          {showAdd ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAdd ? "Cancel" : "Add Stream"}
        </Button>
      </div>

      {showAdd && (
        <div className="rounded-xl border border-primary/30 p-4 space-y-3" style={{ background: "oklch(0.13 0.012 260)" }}>
          <h3 className="text-sm font-semibold">New Market Stream</h3>
          <TypeSelector value={form.type} onChange={v => setForm(f => ({ ...f, type: v }))} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Title *</Label>
              <Input placeholder="e.g. S&P 500" value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Position</Label>
              <Input type="number" min={1} value={form.position}
                onChange={e => setForm(f => ({ ...f, position: Number(e.target.value) }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs text-muted-foreground">
                {form.type === "tradingview" ? "TradingView Symbol (e.g. FOREXCOM:SPXUSD, NASDAQ:NDX)" : "YouTube Video ID or URL"}
              </Label>
              <Input
                placeholder={form.type === "tradingview" ? "NASDAQ:NDX" : "video ID or youtube.com/watch?v=..."}
                value={form.symbol} onChange={e => setForm(f => ({ ...f, symbol: e.target.value }))} className="h-8 text-sm" />
            </div>
          </div>
          <div className="flex justify-end">
            <Button size="sm"
              onClick={() => add.mutate({ title: form.title, type: form.type, symbol: form.symbol, position: form.position, isActive: form.isActive })}
              disabled={add.isPending || !form.title.trim() || !form.symbol.trim()}
              className="gap-1.5 text-xs">
              {add.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : (streams ?? []).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
          <TrendingUp className="w-8 h-8 opacity-40" />
          <p className="text-sm">No market streams yet. Click "Add Stream" to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {(streams ?? []).map(s => (
            <div key={s.id} className={cn("rounded-xl border transition-all", editingId === s.id ? "border-primary/40" : "border-border/40")} style={{ background: "oklch(0.13 0.012 260)" }}>
              {editingId === s.id ? (
                <div className="p-4 space-y-3">
                  <TypeSelector value={editForm.type} onChange={v => setEditForm(f => ({ ...f, type: v }))} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Title</Label>
                      <Input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Position</Label>
                      <Input type="number" min={1} value={editForm.position}
                        onChange={e => setEditForm(f => ({ ...f, position: Number(e.target.value) }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-xs text-muted-foreground">Symbol / Video ID</Label>
                      <Input value={editForm.symbol} onChange={e => setEditForm(f => ({ ...f, symbol: e.target.value }))} className="h-8 text-sm" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
                      Active <ToggleBtn active={editForm.isActive} onToggle={() => setEditForm(f => ({ ...f, isActive: !f.isActive }))} />
                    </label>
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="text-xs gap-1"><X className="w-3 h-3" />Cancel</Button>
                      <Button size="sm"
                        onClick={() => update.mutate({ id: s.id, data: { title: editForm.title, type: editForm.type, symbol: editForm.symbol, position: editForm.position, isActive: editForm.isActive } })}
                        disabled={update.isPending} className="text-xs gap-1">
                        {update.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}Save
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-6 h-6 rounded flex items-center justify-center shrink-0">
                    {s.type === "tradingview" ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> : <Tv2 className="w-3.5 h-3.5 text-red-400" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate">{s.title}</span>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0",
                        s.isActive ? "bg-green-500/15 text-green-400" : "bg-muted text-muted-foreground")}>
                        {s.isActive ? "Active" : "Off"}
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0 bg-secondary px-1.5 py-0.5 rounded">{s.type}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{s.symbol}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => toggle.mutate({ id: s.id, isActive: !s.isActive })}
                      className={cn("p-1.5 rounded transition-colors", s.isActive ? "text-green-400 hover:bg-green-400/10" : "text-muted-foreground hover:bg-secondary")}>
                      {s.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => startEdit(s)} className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === s.id ? (
                      <DeleteConfirm id={s.id} confirmId={confirmDeleteId}
                        onConfirm={() => remove.mutate({ id: s.id })} onCancel={() => setConfirmDeleteId(null)} isPending={remove.isPending} />
                    ) : (
                      <button onClick={() => setConfirmDeleteId(s.id)} className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── X Accounts Tab ────────────────────────────────────────────────────────────

function XAccountsTab() {
  const utils = trpc.useUtils();
  const { data: accounts, isLoading } = trpc.xAccounts.list.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const emptyForm = { username: "", displayName: "", position: 1, isActive: true };
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);

  const add = trpc.xAccounts.add.useMutation({
    onSuccess: () => { toast.success("Account added"); setShowAdd(false); setForm(emptyForm); utils.xAccounts.list.invalidate(); utils.tweets.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const update = trpc.xAccounts.update.useMutation({
    onSuccess: () => { toast.success("Account updated"); setEditingId(null); utils.xAccounts.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const remove = trpc.xAccounts.remove.useMutation({
    onSuccess: () => { toast.success("Account removed"); setConfirmDeleteId(null); utils.xAccounts.list.invalidate(); },
    onError: e => toast.error(e.message),
  });
  const toggle = trpc.xAccounts.toggleActive.useMutation({
    onSuccess: () => utils.xAccounts.list.invalidate(),
    onError: () => toast.error("Failed to update"),
  });
  const forceRefresh = trpc.tweets.forceRefresh.useMutation({
    onSuccess: () => { toast.success("Tweets refreshed for all accounts"); utils.tweets.list.invalidate(); },
    onError: e => toast.error("Refresh failed: " + e.message),
  });
  const setStance = trpc.xAccounts.setStance.useMutation({
    onSuccess: () => utils.xAccounts.list.invalidate(),
    onError: e => toast.error("Stance update failed: " + e.message),
  });

  const stanceOptions = [
    { value: "bullish", label: "Bullish", color: "oklch(0.65 0.18 160)" },
    { value: "bearish", label: "Bearish", color: "oklch(0.65 0.18 25)" },
    { value: "neutral", label: "Neutral", color: "oklch(0.65 0.05 260)" },
    { value: "unknown", label: "Unknown", color: "oklch(0.45 0.02 260)" },
  ];

  const startEdit = (a: XAccount) => {
    setEditingId(a.id);
    setEditForm({ username: a.username, displayName: a.displayName ?? "", position: a.position, isActive: a.isActive });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Add X (Twitter) accounts to monitor. Enter the username without the @ symbol.</p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => forceRefresh.mutate()} disabled={forceRefresh.isPending} className="gap-1.5 text-xs">
            {forceRefresh.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Force Refresh
          </Button>
          <Button size="sm" onClick={() => { setShowAdd(s => !s); setForm(emptyForm); }} className="gap-1.5 text-xs">
            {showAdd ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showAdd ? "Cancel" : "Add Account"}
          </Button>
        </div>
      </div>

      {showAdd && (
        <div className="rounded-xl border border-primary/30 p-4 space-y-3" style={{ background: "oklch(0.13 0.012 260)" }}>
          <h3 className="text-sm font-semibold">New X Account</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Username (without @) *</Label>
              <Input placeholder="e.g. Reuters" value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value.replace(/^@/, "") }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Display Name</Label>
              <Input placeholder="e.g. Reuters News" value={form.displayName}
                onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} className="h-8 text-sm" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Position</Label>
              <Input type="number" min={1} value={form.position}
                onChange={e => setForm(f => ({ ...f, position: Number(e.target.value) }))} className="h-8 text-sm" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
              Active <ToggleBtn active={form.isActive} onToggle={() => setForm(f => ({ ...f, isActive: !f.isActive }))} />
            </label>
            <Button size="sm"
              onClick={() => add.mutate({ username: form.username, displayName: form.displayName || undefined, position: form.position, isActive: form.isActive })}
              disabled={add.isPending || !form.username.trim()}
              className="gap-1.5 text-xs">
              {add.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : (accounts ?? []).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
          <XLogo className="w-8 h-8 opacity-40" />
          <p className="text-sm">No X accounts yet. Click "Add Account" to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {(accounts ?? []).map(a => (
            <div key={a.id} className={cn("rounded-xl border transition-all", editingId === a.id ? "border-primary/40" : "border-border/40")} style={{ background: "oklch(0.13 0.012 260)" }}>
              {editingId === a.id ? (
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Username</Label>
                      <Input value={editForm.username}
                        onChange={e => setEditForm(f => ({ ...f, username: e.target.value.replace(/^@/, "") }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Display Name</Label>
                      <Input value={editForm.displayName}
                        onChange={e => setEditForm(f => ({ ...f, displayName: e.target.value }))} className="h-8 text-sm" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Position</Label>
                      <Input type="number" min={1} value={editForm.position}
                        onChange={e => setEditForm(f => ({ ...f, position: Number(e.target.value) }))} className="h-8 text-sm" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
                      Active <ToggleBtn active={editForm.isActive} onToggle={() => setEditForm(f => ({ ...f, isActive: !f.isActive }))} />
                    </label>
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="text-xs gap-1"><X className="w-3 h-3" />Cancel</Button>
                      <Button size="sm"
                        onClick={() => update.mutate({ id: a.id, data: { username: editForm.username, displayName: editForm.displayName || undefined, position: editForm.position, isActive: editForm.isActive } })}
                        disabled={update.isPending} className="text-xs gap-1">
                        {update.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}Save
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3">
                  <XLogo className="w-4 h-4 text-sky-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate">{a.displayName || `@${a.username}`}</span>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0",
                        a.isActive ? "bg-green-500/15 text-green-400" : "bg-muted text-muted-foreground")}>
                        {a.isActive ? "Active" : "Off"}
                      </span>
                    </div>
                    <a href={`https://x.com/${a.username}`} target="_blank" rel="noopener noreferrer"
                      className="text-[10px] text-sky-400/60 hover:text-sky-400 flex items-center gap-1 mt-0.5 w-fit">
                      <ExternalLink className="w-2.5 h-2.5" />@{a.username}
                    </a>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {/* Stance selector */}
                    <select
                      value={(a as XAccount & { stance?: string }).stance ?? "unknown"}
                      onChange={e => setStance.mutate({ id: a.id, stance: e.target.value as "bullish" | "bearish" | "neutral" | "unknown" })}
                      className="text-[10px] rounded px-1.5 py-1 border-0 outline-none cursor-pointer"
                      style={{
                        background: "oklch(0.13 0.012 260)",
                        color: stanceOptions.find(s => s.value === ((a as XAccount & { stance?: string }).stance ?? "unknown"))?.color ?? "oklch(0.45 0.02 260)",
                        border: "1px solid oklch(0.22 0.015 260)",
                      }}
                    >
                      {stanceOptions.map(s => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    <button onClick={() => toggle.mutate({ id: a.id, isActive: !a.isActive })}
                      className={cn("p-1.5 rounded transition-colors", a.isActive ? "text-green-400 hover:bg-green-400/10" : "text-muted-foreground hover:bg-secondary")}>
                      {a.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => startEdit(a)} className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === a.id ? (
                      <DeleteConfirm id={a.id} confirmId={confirmDeleteId}
                        onConfirm={() => remove.mutate({ id: a.id })} onCancel={() => setConfirmDeleteId(null)} isPending={remove.isPending} />
                    ) : (
                      <button onClick={() => setConfirmDeleteId(a.id)} className="p-1.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-border/30 p-4" style={{ background: "oklch(0.12 0.01 260)" }}>
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="font-semibold text-foreground">Tip:</span> Tweets are fetched via X API v2 and cached for 5 minutes. After adding a new account, tweets will appear within the next refresh cycle.
        </p>
      </div>
    </div>
  );
}

// ─── Newsletter Tab ─────────────────────────────────────────────────────

function NewsletterTab() {
  const { data: subscribers, isLoading } = trpc.newsletter.listSubscribers.useQuery();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-foreground">Newsletter Subscribers</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Manage newsletter subscriptions and send campaigns.</p>
        </div>
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs"
          style={{ background: "oklch(0.55 0.18 250 / 0.1)", border: "1px solid oklch(0.55 0.18 250 / 0.3)", color: "oklch(0.75 0.18 250)" }}
        >
          <Mail className="w-3 h-3" />
          {isLoading ? "..." : `${subscribers?.length ?? 0} subscribers`}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-24 gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-xs">Loading subscribers...</span>
        </div>
      ) : !subscribers?.length ? (
        <div
          className="flex flex-col items-center justify-center h-32 gap-2 rounded-xl"
          style={{ background: "oklch(0.10 0.01 260)", border: "1px solid oklch(0.18 0.012 260)" }}
        >
          <Mail className="w-6 h-6 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">No subscribers yet.</p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: "1px solid oklch(0.20 0.015 260)" }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: "oklch(0.11 0.01 260)", borderBottom: "1px solid oklch(0.18 0.012 260)" }}>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">User</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Topics</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Frequency</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((sub: { userId: number; topics: string[] | null; frequency: string | null; isActive: boolean | null; updatedAt: Date }, i: number) => (
                <tr key={sub.userId}
                  className="border-t"
                  style={{ borderColor: "oklch(0.15 0.012 260)", background: i % 2 === 0 ? "oklch(0.09 0.008 260)" : "oklch(0.10 0.01 260)" }}
                >
                  <td className="px-4 py-2 text-foreground font-mono">{sub.userId}</td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {(sub.topics ?? []).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-2">
                    <span className="px-1.5 py-0.5 rounded text-[10px]" style={{ background: "oklch(0.13 0.01 260)", color: "oklch(0.65 0.03 260)" }}>
                      {sub.frequency ?? "daily"}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                      style={{
                        background: sub.isActive ? "oklch(0.55 0.18 160 / 0.15)" : "oklch(0.20 0.01 260)",
                        color: sub.isActive ? "#34d399" : "oklch(0.45 0.02 260)",
                      }}
                    >
                      {sub.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Users Tab ─────────────────────────────────────────────────────

function UsersTab() {
  const utils = trpc.useUtils();
  const { data: users, isLoading } = trpc.adminUsers.list.useQuery();
  const setRole = trpc.adminUsers.setRole.useMutation({
    onSuccess: () => { toast.success("Role updated"); utils.adminUsers.list.invalidate(); },
    onError: e => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold text-foreground">User Management</h2>
        <p className="text-xs text-muted-foreground mt-0.5">View all users and manage admin roles.</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-24 gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-xs">Loading users...</span>
        </div>
      ) : !users?.length ? (
        <div
          className="flex flex-col items-center justify-center h-32 gap-2 rounded-xl"
          style={{ background: "oklch(0.10 0.01 260)", border: "1px solid oklch(0.18 0.012 260)" }}
        >
          <Users className="w-6 h-6 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">No users found.</p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={{ border: "1px solid oklch(0.20 0.015 260)" }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: "oklch(0.11 0.01 260)", borderBottom: "1px solid oklch(0.18 0.012 260)" }}>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Name</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Email</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Role</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u: { id: number; name: string | null; email: string | null; role: "user" | "admin"; createdAt: Date }, i: number) => (
                <tr key={u.id}
                  className="border-t"
                  style={{ borderColor: "oklch(0.15 0.012 260)", background: i % 2 === 0 ? "oklch(0.09 0.008 260)" : "oklch(0.10 0.01 260)" }}
                >
                  <td className="px-4 py-2 text-foreground font-medium">{u.name ?? "—"}</td>
                  <td className="px-4 py-2 text-muted-foreground">{u.email ?? "—"}</td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => setRole.mutate({ userId: u.id, role: u.role === "admin" ? "user" : "admin" })}
                      disabled={setRole.isPending}
                      className="px-2 py-0.5 rounded text-[10px] font-bold transition-colors"
                      style={{
                        background: u.role === "admin" ? "oklch(0.55 0.18 250 / 0.15)" : "oklch(0.20 0.01 260)",
                        color: u.role === "admin" ? "oklch(0.75 0.18 250)" : "oklch(0.50 0.02 260)",
                        border: `1px solid ${u.role === "admin" ? "oklch(0.55 0.18 250 / 0.4)" : "oklch(0.25 0.015 260)"}`,
                      }}
                    >
                      {u.role}
                    </button>
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Main Admin Page ──────────────────────────────────────────────

type TabId = "channels" | "markets" | "x" | "newsletter" | "users";

export default function Admin() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("channels");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "oklch(0.08 0.008 260)" }}>
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6" style={{ background: "oklch(0.08 0.008 260)" }}>
        <div className="flex flex-col items-center gap-3 text-center max-w-sm px-6">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-2"
            style={{ background: "oklch(0.65 0.18 250 / 0.15)", border: "1px solid oklch(0.65 0.18 250 / 0.3)" }}>
            <ShieldAlert className="w-7 h-7 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Authentication Required</h2>
          <p className="text-sm text-muted-foreground">Sign in with an admin account to access the admin panel.</p>
          <a href={getLoginUrl()} className="w-full"><Button className="w-full mt-2">Sign In</Button></a>
          <Link href="/"><Button variant="ghost" size="sm" className="text-muted-foreground">Back to Dashboard</Button></Link>
        </div>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6" style={{ background: "oklch(0.08 0.008 260)" }}>
        <div className="flex flex-col items-center gap-3 text-center max-w-sm px-6">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-2"
            style={{ background: "oklch(0.60 0.22 25 / 0.15)", border: "1px solid oklch(0.60 0.22 25 / 0.3)" }}>
            <ShieldAlert className="w-7 h-7 text-destructive" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Access Denied</h2>
          <p className="text-sm text-muted-foreground">Your account does not have admin privileges.</p>
          <Link href="/"><Button variant="outline" className="mt-2">Back to Dashboard</Button></Link>
        </div>
      </div>
    );
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "channels", label: "News Channels", icon: <Tv2 className="w-3.5 h-3.5" /> },
    { id: "markets", label: "Market Streams", icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: "x", label: "X Accounts", icon: <XLogo className="w-3.5 h-3.5" /> },
    { id: "newsletter", label: "Newsletter", icon: <Mail className="w-3.5 h-3.5" /> },
    { id: "users", label: "Users", icon: <Users className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.008 260)" }}>
      <header className="flex items-center justify-between px-5 py-3 border-b border-border/40"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <div className="flex items-center gap-3">
          <Link href="/">
            <button className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "oklch(0.65 0.18 250)" }}>
              <Tv2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Admin Panel</h1>
              <p className="text-xs text-muted-foreground">Dashboard Configuration</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:block">
            Signed in as <span className="text-foreground font-medium">{user.name}</span>
          </span>
          <div className="w-2 h-2 rounded-full bg-green-400" />
        </div>
      </header>

      <div className="max-w-4xl mx-auto w-full px-4 py-6 space-y-6">
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: "oklch(0.13 0.012 260)" }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all",
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}>
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {activeTab === "channels" && <ChannelsTab />}
        {activeTab === "markets" && <MarketsTab />}
        {activeTab === "x" && <XAccountsTab />}
        {activeTab === "newsletter" && <NewsletterTab />}
        {activeTab === "users" && <UsersTab />}
      </div>
    </div>
  );
}
