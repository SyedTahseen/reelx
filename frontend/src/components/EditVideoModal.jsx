import { useEffect, useState } from "react";
import { AlertCircle, Check, FileVideo, HardDrive, Loader2, Trash2, Upload, X } from "lucide-react";
import { api, updatePostForm } from "../api.js";
import { useApp } from "../ctx.js";
import { FB, TT, YT } from "../ui.jsx";
import DrivePicker from "./DrivePicker.jsx";

const p2 = (n) => String(n).padStart(2, "0");
const ALLOWED_EXT = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"];

function toLocalDate(d) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
function toLocalTime(d) {
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

export default function EditVideoModal({ post, onClose, onSaved }) {
  const { user, toast } = useApp();
  const initialWhen = new Date(post.publish_at + "Z");

  const [title, setTitle] = useState(post.title || "");
  const [description, setDescription] = useState(post.description || "");
  const [date, setDate] = useState(() => toLocalDate(initialWhen));
  const [time, setTime] = useState(() => toLocalTime(initialWhen));
  const [pl, setPl] = useState({
    youtube: (post.platforms || []).includes("youtube"),
    facebook: (post.platforms || []).includes("facebook"),
    tiktok: (post.platforms || []).includes("tiktok"),
  });
  const ytChannels = user.yt_channels?.length ? user.yt_channels : user.yt_channel ? [user.yt_channel] : [];
  const fbPages = user.fb_pages?.length ? user.fb_pages : user.fb_page ? [user.fb_page] : [];
  const [ytChannelId, setYtChannelId] = useState(
    () => post.yt_channel_id || user.yt_default_channel_id || ytChannels[0]?.id || ""
  );
  const [fbPageId, setFbPageId] = useState(
    () => post.fb_page_id || user.fb_page_id || fbPages[0]?.id || ""
  );
  const [tiktokPrivacy, setTiktokPrivacy] = useState(post.tiktok_privacy || "PUBLIC_TO_EVERYONE");

  const selectedYt = ytChannels.find((c) => c.id === ytChannelId) || ytChannels[0] || null;
  const selectedFb = fbPages.find((p) => p.id === fbPageId) || fbPages[0] || null;

  const [replaceMode, setReplaceMode] = useState("keep"); // "keep" | "upload" | "drive"
  const [file, setFile] = useState(null);
  const [driveFile, setDriveFile] = useState(null);
  const [pct, setPct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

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
    setDate(toLocalDate(d));
    setTime(toLocalTime(d));
  };

  const pickFile = (v) => {
    if (!v) return;
    const dot = v.name.lastIndexOf(".");
    const ext = dot >= 0 ? v.name.slice(dot).toLowerCase() : "";
    if (!ALLOWED_EXT.includes(ext)) {
      setErr("Unsupported video format. Choose MP4, MOV, AVI, MKV, WEBM, or M4V.");
      return;
    }
    setErr("");
    setFile(v);
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    const platforms = Object.keys(pl).filter((k) => pl[k]);
    const when = new Date(`${date}T${time}`);

    if (!title.trim()) return setErr("Add a title.");
    if (!platforms.length) return setErr("Pick at least one platform.");
    if (Number.isNaN(when.getTime())) return setErr("Pick a valid date and time.");
    if (replaceMode === "upload" && !file) return setErr("Choose a replacement video file or switch back to Keep current.");
    if (replaceMode === "drive" && !driveFile) return setErr("Select a Google Drive video or switch back to Keep current.");

    setSaving(true);
    try {
      if (replaceMode === "upload" && file) {
        const fd = new FormData();
        fd.append("title", title.trim());
        fd.append("description", description);
        platforms.forEach((p) => fd.append("platforms", p));
        if (platforms.includes("youtube") && selectedYt?.id) fd.append("yt_channel_id", selectedYt.id);
        if (platforms.includes("facebook") && selectedFb?.id) fd.append("fb_page_id", selectedFb.id);
        if (platforms.includes("tiktok")) fd.append("tiktok_privacy", tiktokPrivacy);
        fd.append("publish_at_utc", when.toISOString());
        fd.append("video", file);
        setPct(0);
        await updatePostForm(post.id, fd, setPct);
      } else {
        const payload = {
          title: title.trim(),
          description,
          platforms,
          publish_at_utc: when.toISOString(),
        };
        if (platforms.includes("youtube") && selectedYt?.id) {
          payload.yt_channel_id = selectedYt.id;
        }
        if (platforms.includes("facebook") && selectedFb?.id) {
          payload.fb_page_id = selectedFb.id;
        }
        if (platforms.includes("tiktok")) {
          payload.tiktok_privacy = tiktokPrivacy;
        }
        if (replaceMode === "drive" && driveFile) {
          payload.drive_file_id = driveFile.id;
        }
        await api.updatePost(post.id, payload);
      }
      await onSaved();
      toast(`Updated "${title.trim()}".`);
      onClose();
    } catch (x) {
      setErr(x.message);
      setPct(null);
      setSaving(false);
    }
  };

  const busy = saving;

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fadeIn items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-video-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg animate-modalIn flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 id="edit-video-title" className="text-base font-medium text-ink">
              Edit scheduled video
            </h2>
            {post.original_name && (
              <p className="mt-0.5 truncate text-xs text-mute">
                Current file: {post.original_name}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-mute transition-colors hover:bg-elev hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="lbl mb-0" htmlFor="edit-title">
                Title*
              </label>
              <span className="font-mono text-[11px] text-subtle">{title.length}/100</span>
            </div>
            <input
              id="edit-title"
              className="inp"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              required
              disabled={busy}
            />
          </div>

          <div>
            <label className="lbl" htmlFor="edit-desc">
              Description
            </label>
            <textarea
              id="edit-desc"
              className="inp min-h-[80px] resize-y"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={busy}
              placeholder="Optional description…"
            />
          </div>

          {/* Platforms */}
          <div>
            <span className="lbl">Post to*</span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                {
                  k: "youtube",
                  label: "YouTube",
                  sub: user.youtube ? selectedYt?.title || user.yt_channel?.title || "Connected" : "Not connected",
                  icon: <YT s={15} />,
                  on: user.youtube,
                },
                {
                  k: "facebook",
                  label: "Facebook Page",
                  sub: user.facebook ? selectedFb?.name || user.fb_page_name || "Connected" : "Not connected",
                  icon: <FB s={16} />,
                  on: user.facebook,
                },
                {
                  k: "tiktok",
                  label: "TikTok",
                  sub: user.tiktok
                    ? user.tiktok_profile?.username || user.tiktok_profile?.display_name || "Connected"
                    : "Not connected",
                  icon: <TT s={16} />,
                  on: user.tiktok,
                },
              ].map((item) => {
                const selected = pl[item.k];
                return (
                  <button
                    key={item.k}
                    type="button"
                    disabled={!item.on || busy}
                    onClick={() => setPl((prev) => ({ ...prev, [item.k]: !prev[item.k] }))}
                    aria-pressed={selected}
                    className={`flex min-w-0 items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
                      !item.on
                        ? "cursor-not-allowed border-line/60 bg-bg/40 opacity-50"
                        : selected
                        ? "border-ink/60 bg-elev"
                        : "border-line bg-bg hover:border-subtle"
                    }`}
                  >
                    {item.icon}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-ink">{item.label}</span>
                      <span className="block truncate text-[11px] text-mute">{item.sub}</span>
                    </span>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "border-white bg-white text-[#0c0d0f]"
                          : "border-line bg-bg text-transparent"
                      }`}
                    >
                      <Check size={11} strokeWidth={3} />
                    </span>
                  </button>
                );
              })}
            </div>

            {pl.youtube && ytChannels.length > 1 && (
              <div className="mt-3 rounded-lg border border-line bg-bg p-3">
                <label className="lbl mb-1" htmlFor="edit-yt-channel">
                  YouTube channel
                </label>
                <select
                  id="edit-yt-channel"
                  className="inp py-1.5 text-xs"
                  value={selectedYt?.id || ""}
                  disabled={busy}
                  onChange={(e) => setYtChannelId(e.target.value)}
                >
                  {ytChannels.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                      {ch.handle ? ` (${ch.handle})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {pl.facebook && fbPages.length > 1 && (
              <div className="mt-3 rounded-lg border border-line bg-bg p-3">
                <label className="lbl mb-1" htmlFor="edit-fb-page">
                  Facebook Page
                </label>
                <select
                  id="edit-fb-page"
                  className="inp py-1.5 text-xs"
                  value={selectedFb?.id || ""}
                  disabled={busy}
                  onChange={(e) => setFbPageId(e.target.value)}
                >
                  {fbPages.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      {pg.name}
                      {pg.category ? ` — ${pg.category}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {pl.tiktok && (
              <div className="mt-3 rounded-lg border border-line bg-bg p-3">
                <label className="lbl mb-1" htmlFor="edit-tt-priv">
                  TikTok delivery &amp; privacy
                </label>
                <select
                  id="edit-tt-priv"
                  className="inp py-1.5 text-xs"
                  value={tiktokPrivacy}
                  disabled={busy}
                  onChange={(e) => setTiktokPrivacy(e.target.value)}
                >
                  <option value="PUBLIC_TO_EVERYONE">Direct post — Public</option>
                  <option value="MUTUAL_FOLLOW_FRIENDS">Direct post — Friends</option>
                  <option value="SELF_ONLY">Direct post — Only me (Private)</option>
                  <option value="INBOX">Send to TikTok Drafts (Inbox)</option>
                </select>
              </div>
            )}
          </div>

          {/* Date & Time */}
          <div>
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
                    className="rounded border border-line bg-bg px-2 py-0.5 text-[11px] text-mute transition-colors hover:border-subtle hover:text-ink"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="lbl" htmlFor="edit-date">
                  Date
                </label>
                <input
                  id="edit-date"
                  type="date"
                  className="inp"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  disabled={busy}
                />
              </div>
              <div className="min-w-0">
                <label className="lbl" htmlFor="edit-time">
                  Time
                </label>
                <input
                  id="edit-time"
                  type="time"
                  className="inp"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                  disabled={busy}
                />
              </div>
            </div>
          </div>

          {/* Optional Replace Video */}
          <div className="border-t border-line pt-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="lbl mb-0">Video file</span>
              <div className="inline-flex rounded-lg border border-line bg-bg p-0.5 text-xs">
                {[
                  ["keep", "Keep current"],
                  ["upload", "Upload new"],
                  ["drive", "Google Drive"],
                ].map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setReplaceMode(m);
                      setErr("");
                    }}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      replaceMode === m ? "bg-elev text-ink" : "text-mute hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {replaceMode === "upload" && (
              !file ? (
                <div className="relative flex flex-col items-center justify-center rounded-lg border border-dashed border-line bg-bg px-4 py-5 text-center transition-colors hover:border-subtle">
                  <input
                    type="file"
                    accept="video/*"
                    disabled={busy}
                    onChange={(e) => pickFile(e.target.files?.[0])}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                  <Upload size={16} className="text-mute" />
                  <p className="mt-1.5 text-xs font-medium text-ink">Choose replacement video</p>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 rounded-lg border border-line bg-bg p-3">
                  <FileVideo size={16} className="shrink-0 text-ink" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-ink">{file.name}</div>
                    <div className="font-mono text-[10px] text-mute">
                      {(file.size / 1048576).toFixed(1)} MB
                    </div>
                  </div>
                  {!busy && (
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="p-1 text-mute hover:text-bad"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )
            )}

            {replaceMode === "drive" && (
              <DrivePicker
                selected={driveFile}
                onSelect={setDriveFile}
                disabled={busy}
              />
            )}
          </div>

          {err && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-xs text-bad"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span className="min-w-0 break-words">{err}</span>
            </div>
          )}

          {pct !== null && (
            <div className="rounded-lg border border-line bg-bg p-3">
              <div className="flex items-center justify-between text-xs text-ink">
                <span>{pct < 1 ? "Uploading replacement…" : "Saving…"}</span>
                <span className="font-mono">{Math.round(pct * 100)}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elev">
                <div
                  className="h-full rounded-full bg-white transition-all duration-150"
                  style={{ width: `${Math.round(pct * 100)}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <button type="button" className="btn-ghost" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  {replaceMode === "drive" ? "Importing from Drive…" : "Saving…"}
                </>
              ) : (
                "Save changes"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
