import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CalendarClock,
  Check,
  Clock,
  CloudUpload,
  FileVideo,
  Globe2,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { createPost } from "../api.js";
import { useApp } from "../ctx.js";
import { FB, PageHead, Play, YT } from "../ui.jsx";

const p2 = (n) => String(n).padStart(2, "0");
const ALLOWED_EXT = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"];

function formatDateInput(d) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
function formatTimeInput(d) {
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${p2(s)}`;
}

function PlatformToggle({ k, label, sub, icon, on, selected, onToggle, busy }) {
  return (
    <button
      type="button"
      disabled={!on || busy}
      onClick={() => onToggle(k)}
      aria-pressed={selected}
      className={`group relative flex flex-1 min-w-[180px] items-center gap-3 rounded-xl border p-3.5 text-left transition ${
        !on
          ? "cursor-not-allowed border-line/60 bg-bg/40 opacity-50"
          : selected
          ? "border-accent bg-accent/12 shadow-[0_0_0_1px_rgba(92,128,255,0.4)]"
          : "border-line bg-bg/60 hover:border-mute/50 hover:bg-elev/60"
      }`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line/80 bg-panel">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-ink">{label}</div>
        <div className="truncate text-xs text-mute">{sub}</div>
      </div>
      <div
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          selected
            ? "border-accent bg-accent text-white"
            : "border-line bg-bg text-transparent"
        }`}
      >
        <Check size={12} strokeWidth={3} />
      </div>
    </button>
  );
}

export default function NewVideo() {
  const { user, loadPosts, toast } = useApp();
  const nav = useNavigate();
  const [params] = useSearchParams();

  const initialDate = useMemo(() => {
    const qDate = params.get("date");
    const d0 = new Date(Date.now() + 15 * 6e4);
    if (qDate && /^\d{4}-\d{2}-\d{2}$/.test(qDate)) {
      return { date: qDate, time: "10:00" };
    }
    return { date: formatDateInput(d0), time: formatTimeInput(d0) };
  }, [params]);

  const [f, setF] = useState({
    title: "",
    description: "",
    date: initialDate.date,
    time: initialDate.time,
  });
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [duration, setDuration] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [pl, setPl] = useState({ youtube: Boolean(user.youtube), facebook: Boolean(!user.youtube && user.facebook) });
  const [pct, setPct] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      setDuration(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const setField = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));
  const togglePlatform = (k) => setPl((prev) => ({ ...prev, [k]: !prev[k] }));

  const when = new Date(`${f.date}T${f.time}`);
  const valid = !Number.isNaN(when.getTime());
  const busy = pct !== null;

  const acceptFile = (v) => {
    if (!v) return;
    const ext = v.name.slice(v.name.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      setErr("Unsupported video format. Choose MP4, MOV, AVI, MKV, WEBM, or M4V.");
      return;
    }
    setErr("");
    setFile(v);
    if (!f.title.trim()) {
      setF((prev) => ({ ...prev, title: v.name.replace(/\.[^.]+$/, "").slice(0, 100) }));
    }
  };

  const applyPreset = (type) => {
    const d = new Date();
    if (type === "15m") d.setMinutes(d.getMinutes() + 15);
    else if (type === "1h") d.setHours(d.getHours() + 1);
    else if (type === "tmrw9") {
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
    } else if (type === "tmrw18") {
      d.setDate(d.getDate() + 1);
      d.setHours(18, 0, 0, 0);
    }
    setF((prev) => ({ ...prev, date: formatDateInput(d), time: formatTimeInput(d) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    const platforms = Object.keys(pl).filter((k) => pl[k]);
    if (!file) return setErr("Choose a video file to upload.");
    if (!f.title.trim()) return setErr("Add a title for your video.");
    if (!platforms.length) return setErr("Pick at least one destination platform.");
    if (!valid) return setErr("Pick a valid publish date and time.");

    const fd = new FormData();
    fd.append("video", file);
    fd.append("title", f.title.trim());
    fd.append("description", f.description);
    platforms.forEach((p) => fd.append("platforms", p));
    fd.append("publish_at_utc", when.toISOString());

    setPct(0);
    try {
      await createPost(fd, setPct);
      await loadPosts();
      toast(`"${f.title.trim()}" scheduled successfully!`);
      nav("/");
    } catch (x) {
      setErr(x.message);
      setPct(null);
    }
  };

  const fileSizeMb = file ? file.size / 1048576 : 0;
  const uploadedMb = busy && file ? fileSizeMb * pct : 0;
  const fileExt = file ? file.name.split(".").pop()?.toUpperCase() : "";
  const selectedPlatforms = Object.keys(pl).filter((k) => pl[k]);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <>
      <PageHead
        eyebrow="Composer"
        title="Schedule a video"
        sub="Upload your master file, choose your destinations, and lock in the release slot."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_0.9fr]">
        {/* Main Composer Form */}
        <form onSubmit={submit} className="card space-y-6">
          {/* Step 1: Video Dropzone */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">
                1. Video file
              </span>
              <span className="font-mono text-[11px] text-mute/80">MP4, MOV, MKV, WEBM · max 4 GB</span>
            </div>

            {!file ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!busy) setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (!busy && e.dataTransfer.files?.[0]) acceptFile(e.dataTransfer.files[0]);
                }}
                className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                  dragOver
                    ? "border-accent bg-accent/15 scale-[1.01]"
                    : "border-line bg-bg/50 hover:border-accent/60 hover:bg-soft/40"
                }`}
              >
                <input
                  type="file"
                  accept="video/*"
                  aria-label="Video file"
                  disabled={busy}
                  onChange={(e) => acceptFile(e.target.files?.[0])}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent/15 text-accent">
                  <CloudUpload size={22} />
                </div>
                <p className="mt-3.5 font-display text-sm font-bold text-ink">
                  {dragOver ? "Drop your video to attach" : "Drag & drop your video here, or click to browse"}
                </p>
                <p className="mt-1 text-xs text-mute">
                  Stored securely until your scheduled release time
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-3.5 rounded-2xl border border-accent/35 bg-soft/60 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent">
                  <FileVideo size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-ink">{file.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-mute">
                    <span className="rounded bg-elev px-1.5 py-0.5 font-semibold text-ink/90">{fileExt}</span>
                    <span>{fileSizeMb.toFixed(1)} MB</span>
                    {duration && <span>· {formatDuration(duration)}</span>}
                  </div>
                </div>
                {!busy && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    aria-label="Remove selected video"
                    className="rounded-lg p-2 text-mute transition hover:bg-bad/15 hover:text-bad"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Details */}
          <div className="space-y-4 border-t border-line/60 pt-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-[0.08em] text-mute" htmlFor="t">
                  2. Title *
                </label>
                <span className={`font-mono text-[11px] ${f.title.length >= 95 ? "text-warn" : "text-mute"}`}>
                  {f.title.length}/100
                </span>
              </div>
              <input
                id="t"
                className="inp"
                value={f.title}
                onChange={setField("title")}
                maxLength={100}
                required
                disabled={busy}
                placeholder="Behind the scenes, ep. 4"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-mute" htmlFor="d">
                Description
              </label>
              <textarea
                id="d"
                className="inp min-h-[96px] resize-y"
                rows={3}
                value={f.description}
                onChange={setField("description")}
                disabled={busy}
                placeholder="Tell viewers what this video is about, add links or hashtags…"
              />
            </div>
          </div>

          {/* Step 3: Destinations */}
          <div className="border-t border-line/60 pt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">
                3. Publish destinations *
              </span>
              {!(user.youtube && user.facebook) && (
                <Link to="/accounts" className="text-xs font-semibold text-accent hover:underline">
                  Connect channels →
                </Link>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <PlatformToggle
                k="youtube"
                label="YouTube"
                sub={user.youtube ? "Channel connected" : "Not connected"}
                icon={<YT s={18} />}
                on={user.youtube}
                selected={pl.youtube}
                onToggle={togglePlatform}
                busy={busy}
              />
              <PlatformToggle
                k="facebook"
                label="Facebook Page"
                sub={user.facebook ? user.fb_page_name || "Page connected" : "Not connected"}
                icon={<FB s={20} />}
                on={user.facebook}
                selected={pl.facebook}
                onToggle={togglePlatform}
                busy={busy}
              />
            </div>
          </div>

          {/* Step 4: Schedule Date & Time */}
          <div className="border-t border-line/60 pt-5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">
                4. Release schedule *
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ["15m", "+15 min"],
                  ["1h", "+1 hour"],
                  ["tmrw9", "Tmrw 9 AM"],
                  ["tmrw18", "Tmrw 6 PM"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    disabled={busy}
                    onClick={() => applyPreset(id)}
                    className="rounded-lg border border-line bg-bg/70 px-2.5 py-1 text-[11px] font-medium text-mute transition hover:border-accent/50 hover:text-ink disabled:opacity-50"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-mute" htmlFor="dt">
                  Date
                </label>
                <input
                  id="dt"
                  type="date"
                  className="inp"
                  value={f.date}
                  onChange={setField("date")}
                  required
                  disabled={busy}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-mute" htmlFor="tm">
                  Time
                </label>
                <input
                  id="tm"
                  type="time"
                  className="inp"
                  value={f.time}
                  onChange={setField("time")}
                  required
                  disabled={busy}
                />
              </div>
            </div>
          </div>

          {err && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-bad/30 bg-bad/12 px-3.5 py-2.5 text-sm font-medium text-bad"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {busy && (
            <div className="rounded-xl border border-accent/30 bg-soft/60 p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2 text-ink">
                  <Loader2 size={14} className="animate-spin text-accent" />
                  {pct < 1 ? "Uploading video…" : "Finalizing schedule…"}
                </span>
                <span className="font-mono text-accent">{Math.round(pct * 100)}%</span>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-bg">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4a6ef5] via-[#7c9eff] to-[#a78bfa] transition-all duration-150"
                  style={{ width: `${Math.round(pct * 100)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-mute">
                <span>Keep this tab open until upload completes</span>
                {file && (
                  <span className="font-mono">
                    {uploadedMb.toFixed(1)} / {fileSizeMb.toFixed(1)} MB
                  </span>
                )}
              </div>
            </div>
          )}

          <button className="btn w-full py-3 text-sm" disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Uploading {Math.round(pct * 100)}%…
              </>
            ) : (
              <>
                <CalendarClock size={16} />
                Schedule video
              </>
            )}
          </button>
        </form>

        {/* Right Sticky Preview Column */}
        <div className="space-y-5 lg:sticky lg:top-8">
          {/* Live Video Preview Card */}
          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <span className="eyebrow">Live Preview</span>
              {duration && (
                <span className="rounded-md bg-elev px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                  {formatDuration(duration)}
                </span>
              )}
            </div>

            {previewUrl ? (
              <div className="overflow-hidden rounded-xl border border-line bg-black">
                <video
                  src={previewUrl}
                  controls
                  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                  className="aspect-video w-full object-contain"
                />
              </div>
            ) : (
              <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl border border-line/80 bg-gradient-to-br from-[#1d2b7a] via-[#3450d6] to-[#111528]">
                <div
                  aria-hidden
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 25% 25%, rgba(255,255,255,0.4), transparent 55%)",
                  }}
                />
                <div className="relative flex flex-col items-center gap-2 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm ring-1 ring-white/25">
                    <Play size={18} />
                  </div>
                  <span className="text-xs font-medium text-white/75">Video preview appears here</span>
                </div>
              </div>
            )}

            <h3 className="mt-4 break-words font-display text-base font-bold text-ink">
              {f.title.trim() || "Untitled video"}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-mute">
              {f.description.trim() || "Your video description will appear here once you add one."}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/60 pt-3.5">
              <span className="text-[11px] font-medium text-mute">Publishing to:</span>
              {selectedPlatforms.length > 0 ? (
                selectedPlatforms.map((p) => (
                  <span
                    key={p}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-elev px-2 py-0.5 text-[11px] font-semibold text-ink"
                  >
                    {p === "youtube" ? <YT s={11} /> : <FB s={12} />}
                    {p === "youtube" ? "YouTube" : "Facebook"}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-warn">No platform selected</span>
              )}
            </div>
          </section>

          {/* Broadcast Slot Summary */}
          <section className="relative overflow-hidden rounded-2xl border border-accent/35 bg-gradient-to-br from-[#18296c] via-[#2642a8] to-[#4c72ff] p-6 text-white shadow-glow">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl"
            />
            <div className="relative">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                <Sparkles size={12} />
                Scheduled Broadcast
              </div>
              <div className="mt-2 font-display text-2xl font-bold leading-snug">
                {valid
                  ? when.toLocaleString([], {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })
                  : "Select date & time"}
              </div>
              <div className="mt-3 space-y-1.5 text-xs text-white/80">
                <div className="flex items-center gap-2">
                  <Globe2 size={14} className="shrink-0 text-white/70" />
                  <span>{timezone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={14} className="shrink-0 text-white/70" />
                  <span>Publishes automatically at this exact time</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
