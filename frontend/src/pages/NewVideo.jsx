import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createPost } from "../api.js";
import { useApp } from "../ctx.js";
import { FB, PageHead, Play, YT } from "../ui.jsx";

const p2 = (n) => String(n).padStart(2, "0");
function Tog({ k, on, pl, setPl, busy, children }) {
  return (
    <label className={`flex min-w-[150px] flex-1 items-center gap-2.5 rounded-xl border p-3 font-bold ${on ? "cursor-pointer" : "cursor-not-allowed opacity-50"} ${pl[k] ? "border-2 border-accent bg-soft" : "border-line"}`}>
      {children}<input type="checkbox" className="ml-auto" disabled={!on || busy} checked={pl[k]} onChange={(e) => setPl({ ...pl, [k]: e.target.checked })} /></label>
  );
}

export default function NewVideo() {
  const { user, loadPosts } = useApp(), nav = useNavigate();
  const d0 = new Date(Date.now() + 5 * 6e4);
  const [f, setF] = useState({ title: "", description: "", date: `${d0.getFullYear()}-${p2(d0.getMonth() + 1)}-${p2(d0.getDate())}`, time: `${p2(d0.getHours())}:${p2(d0.getMinutes())}` });
  const [file, setFile] = useState(null), [pl, setPl] = useState({ youtube: user.youtube, facebook: false });
  const [pct, setPct] = useState(null), [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const when = new Date(`${f.date}T${f.time}`), valid = !isNaN(when);
  const pick = (e) => {
    const v = e.target.files[0]; setFile(v || null);
    if (v && !f.title) setF({ ...f, title: v.name.replace(/\.[^.]+$/, "") });
  };
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    const platforms = Object.keys(pl).filter((k) => pl[k]);
    if (!file) return setErr("Choose a video file.");
    if (!platforms.length) return setErr("Pick at least one platform.");
    if (!valid) return setErr("Pick a valid date and time.");
    const fd = new FormData();
    fd.append("video", file); fd.append("title", f.title); fd.append("description", f.description);
    platforms.forEach((p) => fd.append("platforms", p)); fd.append("publish_at_utc", when.toISOString());
    setPct(0);
    try { await createPost(fd, setPct); await loadPosts(); nav("/"); }
    catch (x) { setErr(x.message); setPct(null); }
  };
  const busy = pct !== null;
  return (
    <div className="grid items-start gap-x-14 lg:grid-cols-[1fr_1.15fr] lg:grid-rows-[auto_1fr] lg:pt-8">
      <div className="order-1 lg:col-start-1 lg:row-start-1">
        <PageHead eyebrow="New video" title="Schedule a video" sub="Upload it, choose where it goes, and set the time. Reelclock posts it for you." />
      </div>
      <div className="order-3 lg:col-start-1 lg:row-start-2">
        <section className="card"><div className="eyebrow">Preview</div>
          <div className="my-3.5 grid h-40 place-items-center rounded-lg bg-[#3b5bff]"><Play /></div>
          <b className="break-words">{f.title || "Your title"}</b></section>
        <section className="mt-5 rounded-2xl bg-gradient-to-br from-[#16286e] to-[#4f86ff] p-6 text-white">
          <div className="font-mono text-[11px] uppercase tracking-[.14em] text-white/70">Goes live</div>
          <div className="my-1.5 text-2xl font-semibold">{valid ? when.toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—"}</div>
          <p className="text-sm text-white/70">{Intl.DateTimeFormat().resolvedOptions().timeZone} (your device's timezone)</p>
          <p className="mt-1 text-sm text-white/70">Posts automatically at this time.</p></section>
      </div>
      <div className="relative order-2 pb-10 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div aria-hidden className="absolute inset-x-0 bottom-0 top-20 rounded-3xl bg-gradient-to-b from-transparent via-[#16286e] to-[#5b8cff]" />
        <form onSubmit={submit} className="card light relative z-10 mx-auto w-[calc(100%-1.5rem)] max-w-xl p-5 shadow-2xl sm:w-[calc(100%-4rem)] sm:p-6 md:p-7">
          <div className="relative rounded-lg border-2 border-dashed border-accent bg-soft px-4 py-8 text-center">
            <input type="file" accept="video/*" aria-label="Video file" onChange={pick} disabled={busy} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            <b className="block break-all text-accent">{file ? file.name : "Drop your video here, or tap to browse"}</b>
            <span className="text-sm text-mute">{file ? `${(file.size / 1048576).toFixed(1)} MB` : "MP4, MOV, WEBM · up to 4 GB"}</span></div>
          <label className="lbl" htmlFor="t">Title*</label>
          <input id="t" className="inp" value={f.title} onChange={set("title")} maxLength={100} required placeholder="Behind the scenes, ep. 4" />
          <label className="lbl" htmlFor="d">Description</label>
          <textarea id="d" className="inp" rows={3} value={f.description} onChange={set("description")} placeholder="Tell viewers what this video is about..." />
          <label className="lbl">Post to*</label>
          <div className="flex flex-wrap gap-3"><Tog k="youtube" on={user.youtube} pl={pl} setPl={setPl} busy={busy}><YT s={20} /> YouTube</Tog><Tog k="facebook" on={user.facebook} pl={pl} setPl={setPl} busy={busy}><FB s={22} /> Facebook Page</Tog></div>
          {!(user.youtube && user.facebook) && <p className="mt-2 text-sm text-mute">Greyed out? <Link to="/accounts" className="font-semibold text-ink underline">Connect the account first</Link>.</p>}
          <div className="flex flex-wrap gap-4">
            <div className="min-w-[140px] flex-1"><label className="lbl" htmlFor="dt">Date*</label><input id="dt" type="date" className="inp" value={f.date} onChange={set("date")} required /></div>
            <div className="min-w-[140px] flex-1"><label className="lbl" htmlFor="tm">Time*</label><input id="tm" type="time" className="inp" value={f.time} onChange={set("time")} required /></div></div>
          {err && <div role="alert" className="mt-5 rounded-md bg-bad/15 px-3 py-2 text-sm font-medium text-bad">{err}</div>}
          {busy && (<div className="mt-5"><div className="h-2 overflow-hidden rounded bg-line"><div className="h-2 rounded bg-accent transition-all" style={{ width: `${Math.round(pct * 100)}%` }} /></div>
            <p className="mt-1.5 text-sm text-mute">{pct < 1 ? `Uploading ${Math.round(pct * 100)}%… keep this page open` : "Saving…"}</p></div>)}
          <button className="btn mt-6 w-full py-3" disabled={busy}>{busy ? "Uploading…" : "Schedule video"}</button>
        </form>
      </div>
    </div>
  );
}
