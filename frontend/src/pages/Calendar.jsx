import { useState } from "react";
import { useApp } from "../ctx.js";
import { Badge } from "../ui.jsx";

const PILL = { scheduled: "bg-warn/15 text-warn", posting: "bg-soft text-accent", done: "bg-ok/15 text-ok", failed: "bg-bad/15 text-bad" };
const DOT = { scheduled: "bg-warn", posting: "bg-accent", done: "bg-ok", failed: "bg-bad" };
const hm = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export default function Calendar() {
  const { posts } = useApp();
  const [cur, setCur] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [sel, setSel] = useState(() => new Date());
  const move = (n) => setCur(new Date(cur.getFullYear(), cur.getMonth() + n, 1));
  const goToday = () => { const n = new Date(); setCur(new Date(n.getFullYear(), n.getMonth(), 1)); setSel(n); };
  const start = new Date(cur.getFullYear(), cur.getMonth(), 1 - ((cur.getDay() + 6) % 7));
  const today = new Date().toDateString(), chosen = sel.toDateString();
  const ev = posts.map((p) => ({ ...p, d: new Date(p.publish_at + "Z") }));
  const on = (d) => ev.filter((e) => e.d.toDateString() === d.toDateString()).sort((a, b) => a.d - b.d);
  const cells = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><div className="eyebrow">Calendar</div>
          <h1 className="mt-3 text-[32px] font-light tracking-tight sm:text-[40px] md:text-[56px]">{cur.toLocaleString([], { month: "long", year: "numeric" })}</h1></div>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" aria-label="Previous month" onClick={() => move(-1)}>&lt;</button>
          <button className="btn btn-ghost btn-sm" onClick={goToday}>Today</button>
          <button className="btn btn-ghost btn-sm" aria-label="Next month" onClick={() => move(1)}>&gt;</button></div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line text-[13px]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="bg-panel p-1.5 text-center text-[11px] font-bold text-mute sm:text-[13px]">{d}</div>)}
        {cells.map((d) => {
          const day = on(d);
          return (
            <button type="button" key={+d} onClick={() => setSel(d)} aria-label={d.toDateString()}
              className={`min-h-14 overflow-hidden p-1 text-left align-top sm:min-h-24 sm:p-1.5 ${d.getMonth() !== cur.getMonth() ? "bg-bg text-mute" : "bg-panel"} ${d.toDateString() === chosen ? "ring-2 ring-inset ring-accent" : ""}`}>
              <b className={d.toDateString() === today ? "rounded-full bg-accent px-1.5 text-white" : ""}>{d.getDate()}</b>
              <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden">{day.slice(0, 4).map((p) => <i key={p.id} className={`h-1.5 w-1.5 rounded-full ${DOT[p.status]}`} />)}</span>
              <span className="hidden sm:block">
                {day.slice(0, 3).map((p) => <span key={p.id} title={p.title} className={`mt-1 block truncate rounded px-1.5 py-0.5 text-xs ${PILL[p.status]}`}>{hm(p.d)} {p.title}</span>)}
                {day.length > 3 && <span className="text-xs text-mute">+{day.length - 3} more</span>}
              </span>
            </button>
          );
        })}
      </div>
      <section className="card mt-5">
        <div className="eyebrow">{sel.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</div>
        {on(sel).map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 border-t border-line py-3 first:mt-2 first:border-0">
            <div className="min-w-0"><b className="block truncate">{p.title}</b><span className="text-sm text-mute">{hm(p.d)}</span></div>
            <Badge s={p.status} /></div>))}
        {!on(sel).length && <p className="mt-2 text-sm text-mute">Nothing scheduled this day.</p>}
      </section>
    </>
  );
}
