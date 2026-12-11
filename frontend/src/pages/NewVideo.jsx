import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Clock,
  CloudUpload,
  FileVideo,
  Globe2,
  Loader2,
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
      className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 ease-smooth active:scale-[0.98] ${
        !on
          ? "cursor-not-allowed border-[#e5e7eb] bg-[#f9fafb] opacity-50"
          : selected
          ? "border-[#2563eb] bg-[#eff6ff] ring-1 ring-[#2563eb]"
          : "border-[#dde1e8] bg-white hover:-translate-y-[1px] hover:border-[#9ca3af]"
      }`}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-[#111216]">{label}</div>
        <div className="truncate text-xs text-[#6b7280]">{sub}</div>
      </div>
      <div
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-smooth ${
          selected
            ? "scale-100 border-[#2563eb] bg-[#2563eb] text-white"
            : "scale-95 border-[#cbd5e1] bg-white text-transparent"
        }`}
      >
        <Check size={12} strokeWidth={3} className={`transition-transform duration-200 ${selected ? "scale-100" : "scale-0"}`} />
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
  const [pl, setPl] = useState({
    youtube: Boolean(user.youtube),
    facebook: Boolean(!user.youtube && user.facebook),
  });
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
    const dot = v.name.lastIndexOf(".");
    const ext = dot >= 0 ? v.name.slice(dot).toLowerCase() : "";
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
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
      {/* Left Header + Preview Column (mobile: header top, form middle, preview bottom) */}
      <div className="order-1 min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-1">
        <PageHead
          eyebrow="New video"
          title="Schedule a video"
          sub="Upload your file, choose where it goes, and set the time. Reelclock posts it automatically."
        />
      </div>

      <div className="order-3 min-w-0 animate-revealUp space-y-5 lg:col-span-5 lg:col-start-1 lg:row-start-2" style={{ "--d": "110ms" }}>
        {/* Live Preview Card */}
        <section className="card">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="eyebrow">Preview</span>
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
            <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl border border-line bg-gradient-to-br from-[#16286e] via-[#2654d8] to-[#111524]">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 ring-1 ring-white/25">
                  <Play size={16} />
                </div>
                <span className="text-xs font-medium text-white/75">Video preview</span>
              </div>
            </div>
          )}

          <h3 className="mt-4 break-words font-display text-base font-semibold text-ink">
            {f.title.trim() || "Your video title"}
          </h3>
          {f.description.trim() && (
            <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-mute">
              {f.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5">
            <span className="text-xs text-mute">Posting to:</span>
            {selectedPlatforms.length > 0 ? (
              selectedPlatforms.map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-2.5 py-0.5 text-[11px] font-medium text-ink"
                >
                  {p === "youtube" ? <YT s={11} /> : <FB s={12} />}
                  {p === "youtube" ? "YouTube" : "Facebook"}
                </span>
              ))
            ) : (
              <span className="text-xs text-warn">Select a platform</span>
            )}
          </div>
        </section>

        {/* Broadcast Time Card */}
        <section className="rounded-2xl border border-line bg-gradient-to-br from-[#102364] via-[#1c42b8] to-[#2e85ff] p-5 text-white sm:p-6">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/75">Goes live</div>
          <div className="mt-1.5 font-display text-xl font-semibold leading-snug sm:text-2xl">
            {valid
              ? when.toLocaleString([], {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "Pick date & time"}
          </div>
          <div className="mt-3 space-y-1 text-xs text-white/80">
            <div className="flex items-center gap-2">
              <Globe2 size={13} className="shrink-0 text-white/70" />
              <span className="truncate">{timezone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={13} className="shrink-0 text-white/70" />
              <span>Publishes automatically at this time.</span>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Floating White Form inside Pipe-style Blue Gradient Pedestal */}
      <div className="order-2 min-w-0 animate-revealUp lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1" style={{ "--d": "60ms" }}>
        <div className="blue-pedestal">
          <form
            onSubmit={submit}
            className="light-card relative z-10 mx-auto w-full rounded-2xl bg-white p-5 shadow-2xl sm:p-7 md:p-8"
          >
            {/* Upload Dropzone */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <span className="lbl mb-0">Video file*</span>
                <span className="font-mono text-[11px] text-[#6b7280]">MP4, MOV, MKV, WEBM · max 4 GB</span>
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
                  className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-all duration-200 ease-smooth ${
                    dragOver
                      ? "scale-[1.01] border-[#2563eb] bg-[#eff6ff] shadow-md"
                      : "border-[#bfdbfe] bg-[#f8fbff] hover:border-[#2563eb]"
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
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dbeafe] text-[#2563eb]">
                    <CloudUpload size={20} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#111216]">
                    {dragOver ? "Drop your video here" : "Drop your video here, or tap to browse"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6b7280]">Up to 4 GB per upload</p>
                </div>
              ) : (
                <div className="flex animate-panelSwap items-center gap-3 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2563eb] text-white">
                    <FileVideo size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#111216]">{file.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-[#4b5563]">
                      <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-[#111216]">
                        {fileExt}
                      </span>
                      <span>{fileSizeMb.toFixed(1)} MB</span>
                      {duration && <span>· {formatDuration(duration)}</span>}
                    </div>
                  </div>
                  {!busy && (
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      aria-label="Remove video"
                      className="rounded-lg p-2 text-[#6b7280] transition hover:bg-red-100 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Title & Description */}
            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="lbl mb-0" htmlFor="t">
                    Title*
                  </label>
                  <span className={`font-mono text-[11px] ${f.title.length >= 95 ? "text-amber-600" : "text-[#6b7280]"}`}>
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
                <label className="lbl" htmlFor="d">
                  Description
                </label>
                <textarea
                  id="d"
                  className="inp min-h-[88px] resize-y"
                  rows={3}
                  value={f.description}
                  onChange={setField("description")}
                  disabled={busy}
                  placeholder="Tell viewers what this video is about…"
                />
              </div>
            </div>

            {/* Destinations */}
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="lbl mb-0">Post to*</span>
                {!(user.youtube && user.facebook) && (
                  <Link to="/accounts" className="text-xs font-semibold text-[#2563eb] hover:underline">
                    Connect accounts →
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <PlatformToggle
                  k="youtube"
                  label="YouTube"
                  sub={user.youtube ? "Connected" : "Not connected"}
                  icon={<YT s={16} />}
                  on={user.youtube}
                  selected={pl.youtube}
                  onToggle={togglePlatform}
                  busy={busy}
                />
                <PlatformToggle
                  k="facebook"
                  label="Facebook Page"
                  sub={user.facebook ? user.fb_page_name || "Connected" : "Not connected"}
                  icon={<FB s={18} />}
                  on={user.facebook}
                  selected={pl.facebook}
                  onToggle={togglePlatform}
                  busy={busy}
                />
              </div>
            </div>

            {/* Schedule Date & Time */}
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="lbl mb-0">Publish time*</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ["15m", "+15m"],
                    ["1h", "+1h"],
                    ["tmrw9", "Tmrw 9 AM"],
                    ["tmrw18", "Tmrw 6 PM"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      disabled={busy}
                      onClick={() => applyPreset(id)}
                      className="rounded-full border border-[#dde1e8] bg-[#f8f9fb] px-2.5 py-1 text-[11px] font-medium text-[#4b5563] transition hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-50"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="lbl" htmlFor="dt">
                    Date*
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
                <div className="min-w-0">
                  <label className="lbl" htmlFor="tm">
                    Time*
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
                className="mt-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span className="min-w-0 break-words">{err}</span>
              </div>
            )}

            {busy && (
              <div className="mt-5 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#111216]">
                  <span className="flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin text-[#2563eb]" />
                    {pct < 1 ? "Uploading video…" : "Saving schedule…"}
                  </span>
                  <span className="font-mono text-[#2563eb]">{Math.round(pct * 100)}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#dbeafe]">
                  <div
                    className="h-full rounded-full bg-[#2563eb] transition-all duration-150"
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#4b5563]">
                  <span>Keep this page open</span>
                  {file && (
                    <span className="font-mono">
                      {uploadedMb.toFixed(1)} / {fileSizeMb.toFixed(1)} MB
                    </span>
                  )}
                </div>
              </div>
            )}

            <button className="btn mt-6 w-full py-3" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Uploading {Math.round(pct * 100)}%…
                </>
              ) : (
                "Schedule video"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
