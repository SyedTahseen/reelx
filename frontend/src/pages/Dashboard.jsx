import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, FB, fmt, PageHead, Plats, Play, tile, YT } from "../ui.jsx";

const ACTIVE = ["scheduled", "posting"];
function Row({ p, reload }) {
  const run = (fn) => async () => { try { await fn(); await reload(); } catch (e) { alert(e.message); } };
  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-line py-4 first:border-0">
      <div className={`grid h-14 w-20 flex-none place-items-center rounded-lg sm:h-16 sm:w-28 ${tile(p.id)}`}><Play /></div>
      <div className="min-w-0 flex-1">
        <b className="block truncate">{p.title}</b>
        <div className="text-sm text-mute">{fmt(p.publish_at)}</div>
        <Plats p={p.platforms} />
        {Object.entries(p.results).map(([k, v]) => v.ok
          ? <a key={k} href={v.link} target="_blank" rel="noopener noreferrer" className="block text-sm text-accent">{k}: view post</a>
          : <div key={k} className="text-[13px] text-bad">{k}: {v.error}</div>)}
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <Badge s={p.status} />
        {p.status === "failed" && <button className="btn btn-sm" onClick={run(() => api.retry(p.id))}>Retry</button>}
        {p.status !== "posting" && <button className="btn btn-ghost btn-sm" onClick={() => window.confirm("Delete this video?") && run(() => api.del(p.id))()}>Delete</button>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, posts, loadPosts } = useApp();
  const act = posts.filter((p) => ACTIVE.includes(p.status)).sort((a, b) => a.publish_at.localeCompare(b.publish_at));
  const past = posts.filter((p) => !ACTIVE.includes(p.status)).sort((a, b) => b.publish_at.localeCompare(a.publish_at));
  const count = (s) => posts.filter((p) => p.status === s).length;
  const h = new Date().getHours();
  const hi = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const week = [0, 0, 0, 0, 0, 0, 0];
  posts.forEach((p) => {
    const d = new Date(p.publish_at + "Z"), i = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - mon) / 864e5);
    if (i >= 0 && i < 7) week[i]++;
  });
  const mx = Math.max(1, ...week), today = (now.getDay() + 6) % 7;
  const name = user.username[0].toUpperCase() + user.username.slice(1);
  return (
    <>
      <PageHead eyebrow="Dashboard" title={`${hi}, ${name}`} sub="Here's what's going out next.">
        <Link to="/new" className="btn">+ New video</Link>
      </PageHead>
      <div className="mb-6 grid grid-cols-3 gap-2.5 sm:gap-4 md:gap-5">
        {[["Scheduled", act.length, "text-warn"], ["Posted", count("done"), "text-ok"], ["Needs attention", count("failed"), "text-bad"]].map(([l, n, c]) => (
          <div key={l} className="card flex flex-col items-start gap-1.5 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-5"><b className={`text-3xl font-light leading-none sm:text-[44px] ${c}`}>{n}</b><span className="text-xs font-semibold text-mute sm:text-base">{l}</span></div>))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <section className="card">
          <div className="flex items-center justify-between"><h2 className="text-base font-semibold tracking-tight">Upcoming</h2><Link to="/calendar" className="text-sm font-bold text-accent">View calendar</Link></div>
          {[...act, ...past].slice(0, 8).map((p) => <Row key={p.id} p={p} reload={loadPosts} />)}
          {!posts.length && <p className="py-8 text-center text-mute">Nothing scheduled yet.<br /><Link to="/new" className="font-bold text-accent">Schedule your first video</Link></p>}
        </section>
        <div className="grid gap-5">
          <section className="card"><h2 className="mb-2 text-base font-semibold tracking-tight">Connected accounts</h2>
            {[["YouTube", <YT s={20} />, user.youtube, "", "/connect/google"], ["Facebook Page", <FB s={24} />, user.facebook, user.fb_page_name, "/connect/facebook"]].map(([n, i, on, sub, href]) => (
              <div key={n} className="flex items-center gap-3 py-3">{i}<div className="flex-1"><b>{n}</b><div className="text-xs text-mute">{sub}</div></div>
                {on ? <Badge s="connected" /> : <a href={href} className="btn btn-sm">Connect</a>}</div>))}
            <Link to="/accounts" className="text-sm font-bold text-accent">Manage accounts</Link></section>
          <section className="card"><h2 className="text-base font-semibold tracking-tight">This week</h2>
            <div className="mt-3.5 flex h-[120px] items-end gap-2.5">
              {week.map((n, i) => (
                <div key={i} className="flex h-full flex-1 flex-col justify-end gap-1.5 text-center text-xs text-mute">
                  <i title={`${n} video(s)`} style={{ height: Math.round((n / mx) * 80) + 6 }} className={`block rounded-md bg-accent ${i === today ? "opacity-100" : "opacity-40"}`} />{"MTWTFSS"[i]}</div>))}
            </div></section>
        </div>
      </div>
    </>
  );
}
