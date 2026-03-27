import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Loader2,
  ShieldAlert,
  Tv2,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Channel } from "../../../drizzle/schema";

interface ChannelFormData {
  title: string;
  description: string;
  youtubeUrl: string;
  position: number;
  isActive: boolean;
}

const emptyForm: ChannelFormData = {
  title: "",
  description: "",
  youtubeUrl: "",
  position: 1,
  isActive: true,
};

export default function Admin() {
  const { user, loading } = useAuth();
  const utils = trpc.useUtils();

  const { data: channels, isLoading: channelsLoading } = trpc.channels.list.useQuery();

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ChannelFormData>(emptyForm);
  const [editForm, setEditForm] = useState<ChannelFormData>(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const addChannel = trpc.channels.add.useMutation({
    onSuccess: () => {
      toast.success("Channel added successfully");
      setShowAddForm(false);
      setForm(emptyForm);
      utils.channels.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const updateChannel = trpc.channels.update.useMutation({
    onSuccess: () => {
      toast.success("Channel updated");
      setEditingId(null);
      utils.channels.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const removeChannel = trpc.channels.remove.useMutation({
    onSuccess: () => {
      toast.success("Channel removed");
      setConfirmDeleteId(null);
      utils.channels.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const toggleActive = trpc.channels.toggleActive.useMutation({
    onSuccess: () => utils.channels.list.invalidate(),
    onError: () => toast.error("Failed to update channel"),
  });

  // Auth guard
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
          <p className="text-sm text-muted-foreground">
            You must be signed in with an admin account to access the admin panel.
          </p>
          <a href={getLoginUrl()} className="w-full">
            <Button className="w-full mt-2">Sign In</Button>
          </a>
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              Back to Viewer
            </Button>
          </Link>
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
          <p className="text-sm text-muted-foreground">
            Your account does not have admin privileges. Contact the site owner to request access.
          </p>
          <Link href="/">
            <Button variant="outline" className="mt-2">Back to Viewer</Button>
          </Link>
        </div>
      </div>
    );
  }

  const startEdit = (channel: Channel) => {
    setEditingId(channel.id);
    setEditForm({
      title: channel.title,
      description: channel.description ?? "",
      youtubeUrl: channel.youtubeUrl,
      position: channel.position,
      isActive: channel.isActive,
    });
  };

  const handleAdd = () => {
    if (!form.title.trim() || !form.youtubeUrl.trim()) {
      toast.error("Title and YouTube URL are required");
      return;
    }
    addChannel.mutate({
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      youtubeUrl: form.youtubeUrl.trim(),
      position: form.position,
      isActive: form.isActive,
    });
  };

  const handleUpdate = (id: number) => {
    if (!editForm.title.trim() || !editForm.youtubeUrl.trim()) {
      toast.error("Title and YouTube URL are required");
      return;
    }
    updateChannel.mutate({
      id,
      data: {
        title: editForm.title.trim(),
        description: editForm.description.trim() || undefined,
        youtubeUrl: editForm.youtubeUrl.trim(),
        position: editForm.position,
        isActive: editForm.isActive,
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.008 260)" }}>
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-border/40"
        style={{ background: "oklch(0.11 0.01 260)" }}>
        <div className="flex items-center gap-3">
          <Link href="/">
            <button className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "oklch(0.65 0.18 250)" }}>
              <Tv2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground">Admin Panel</h1>
              <p className="text-xs text-muted-foreground">Channel Management</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:block">
            Signed in as <span className="text-foreground font-medium">{user.name}</span>
          </span>
          <div className="w-2 h-2 rounded-full bg-green-400" title="Admin" />
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 space-y-6">
        {/* Page title + Add button */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">Channels</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage the YouTube channels displayed in the viewer. Up to 4 channels are shown.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => { setShowAddForm(s => !s); setForm(emptyForm); }}
            className="gap-1.5"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showAddForm ? "Cancel" : "Add Channel"}
          </Button>
        </div>

        {/* Add channel form */}
        {showAddForm && (
          <div className="rounded-xl border border-primary/30 p-5 space-y-4"
            style={{ background: "oklch(0.13 0.012 260)" }}>
            <h3 className="text-sm font-semibold text-foreground">New Channel</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Channel Title *</Label>
                <Input
                  placeholder="e.g. Al Jazeera English"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Position (1–4)</Label>
                <Input
                  type="number"
                  min={1}
                  max={4}
                  value={form.position}
                  onChange={e => setForm(f => ({ ...f, position: Number(e.target.value) }))}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">YouTube URL or Video ID *</Label>
                <Input
                  placeholder="https://www.youtube.com/watch?v=... or video ID"
                  value={form.youtubeUrl}
                  onChange={e => setForm(f => ({ ...f, youtubeUrl: e.target.value }))}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">Description (optional)</Label>
                <Textarea
                  placeholder="Brief description of this channel..."
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="text-sm resize-none h-20"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-muted-foreground">Active by default</span>
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
                  className={cn("transition-colors", form.isActive ? "text-primary" : "text-muted-foreground")}
                >
                  {form.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                </button>
              </label>
              <Button size="sm" onClick={handleAdd} disabled={addChannel.isPending} className="gap-1.5">
                {addChannel.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Channel
              </Button>
            </div>
          </div>
        )}

        {/* Channel list */}
        {channelsLoading ? (
          <div className="flex items-center justify-center py-12 gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Loading channels...</span>
          </div>
        ) : !channels || channels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground rounded-xl border border-dashed border-border/40">
            <Tv2 className="w-8 h-8 opacity-30" />
            <p className="text-sm">No channels yet. Add your first channel above.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {channels.map((channel) => (
              <div
                key={channel.id}
                className={cn(
                  "rounded-xl border transition-all",
                  editingId === channel.id ? "border-primary/40" : "border-border/40"
                )}
                style={{ background: "oklch(0.13 0.012 260)" }}
              >
                {editingId === channel.id ? (
                  /* Edit form */
                  <div className="p-5 space-y-4">
                    <h3 className="text-sm font-semibold text-foreground">Edit Channel</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Channel Title *</Label>
                        <Input
                          value={editForm.title}
                          onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Position (1–4)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={4}
                          value={editForm.position}
                          onChange={e => setEditForm(f => ({ ...f, position: Number(e.target.value) }))}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs text-muted-foreground">YouTube URL or Video ID *</Label>
                        <Input
                          value={editForm.youtubeUrl}
                          onChange={e => setEditForm(f => ({ ...f, youtubeUrl: e.target.value }))}
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs text-muted-foreground">Description</Label>
                        <Textarea
                          value={editForm.description}
                          onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                          className="text-sm resize-none h-20"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <span className="text-xs text-muted-foreground">Active</span>
                        <button
                          type="button"
                          onClick={() => setEditForm(f => ({ ...f, isActive: !f.isActive }))}
                          className={cn("transition-colors", editForm.isActive ? "text-primary" : "text-muted-foreground")}
                        >
                          {editForm.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                        </button>
                      </label>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="gap-1.5 text-xs">
                          <X className="w-3.5 h-3.5" /> Cancel
                        </Button>
                        <Button size="sm" onClick={() => handleUpdate(channel.id)} disabled={updateChannel.isPending} className="gap-1.5 text-xs">
                          {updateChannel.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Channel row */
                  <div className="flex items-center gap-3 px-4 py-3">
                    {/* Position badge */}
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold text-primary-foreground"
                      style={{ background: "oklch(0.65 0.18 250 / 0.25)", border: "1px solid oklch(0.65 0.18 250 / 0.4)" }}>
                      {channel.position}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground truncate">{channel.title}</span>
                        <span className={cn(
                          "text-xs px-1.5 py-0.5 rounded-full font-medium shrink-0",
                          channel.isActive
                            ? "bg-green-500/15 text-green-400"
                            : "bg-muted text-muted-foreground"
                        )}>
                          {channel.isActive ? "Active" : "Off"}
                        </span>
                      </div>
                      {channel.description && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{channel.description}</p>
                      )}
                      <a
                        href={channel.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary/70 hover:text-primary flex items-center gap-1 mt-0.5 w-fit transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {channel.youtubeUrl.length > 50 ? channel.youtubeUrl.slice(0, 50) + "…" : channel.youtubeUrl}
                      </a>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Toggle active */}
                      <button
                        onClick={() => toggleActive.mutate({ id: channel.id, isActive: !channel.isActive })}
                        className={cn(
                          "p-1.5 rounded-lg transition-colors",
                          channel.isActive
                            ? "text-green-400 hover:bg-green-400/10"
                            : "text-muted-foreground hover:bg-secondary"
                        )}
                        title={channel.isActive ? "Deactivate" : "Activate"}
                      >
                        {channel.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => startEdit(channel)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      {confirmDeleteId === channel.id ? (
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-destructive font-medium">Delete?</span>
                          <button
                            onClick={() => removeChannel.mutate({ id: channel.id })}
                            disabled={removeChannel.isPending}
                            className="p-1 rounded text-destructive hover:bg-destructive/10 transition-colors text-xs font-medium"
                          >
                            {removeChannel.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Yes"}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors text-xs"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(channel.id)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete"
                        >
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

        {/* Help note */}
        <div className="rounded-xl border border-border/30 p-4"
          style={{ background: "oklch(0.12 0.01 260)" }}>
          <p className="text-xs text-muted-foreground leading-relaxed">
            <span className="font-semibold text-foreground">Tip:</span> You can use full YouTube URLs (e.g.{" "}
            <code className="text-primary/80 bg-primary/10 px-1 rounded text-xs">https://youtube.com/watch?v=VIDEO_ID</code>),
            short links (<code className="text-primary/80 bg-primary/10 px-1 rounded text-xs">youtu.be/VIDEO_ID</code>),
            or just the 11-character video ID directly. Positions 1–4 map to the grid slots (top-left, top-right, bottom-left, bottom-right).
          </p>
        </div>
      </main>
    </div>
  );
}
