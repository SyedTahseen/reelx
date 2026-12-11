import { useState } from "react";
import { useApp } from "../ctx.js";

const PILL = { scheduled: "bg-warn/15 text-warn", posting: "bg-soft text-accent", done: "bg-ok/15 text-ok", failed: "bg-bad/15 text-bad" };
export default function Calendar() {
  const { posts } = useApp();
  const [cur, setCur] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const move = (n) => setCur(new Date(cur.getFullYear(), cur.getMonth() + n, 1));
  const start = new Date(cur.getFullYear(), cur.getMonth(), 1 - ((cur.getDay() + 6) % 7));
  const today = new Date().toDateString();
  const ev = posts.map((p) => ({ ...p, d: new Date(p.publish_at + "Z") }));
  const cells = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[30px] font-bold tracking-tight">{cur.toLocaleString([], { month: "long", year: "numeric" })}</h1>
        <div className="flex gap-2">
          <button className="btn btn-ghost btn-sm" aria-label="Previous month" onClick={() => move(-1)}>&lt;</button>
          <button className="btn btn-ghost btn-sm" onClick={() => { const n = new Date(); setCur(new Date(n.getFullYear(), n.getMonth(), 1)); }}>Today</button>
          <button className="btn btn-ghost btn-sm" aria-label="Next month" onClick={() => move(1)}>&gt;</button></div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line text-[13px]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="bg-panel p-1.5 text-center font-bold text-mute">{d}</div>)}
        {cells.map((d) => {
          const day = ev.filter((e) => e.d.toDateString() === d.toDateString()).sort((a, b) => a.d - b.d);
          return (
            <div key={+d} className={`min-h-16 overflow-hidden p-1 md:min-h-24 md:p-1.5 ${d.getMonth() !== cur.getMonth() ? "bg-bg text-mute" : "bg-panel"}`}>
              <b className={d.toDateString() === today ? "rounded-full bg-accent px-1.5 text-white" : ""}>{d.getDate()}</b>
              {day.slice(0, 3).map((p) => (
                <span key={p.id} title={p.title} className={`mt-1 block truncate rounded px-1.5 py-0.5 text-xs ${PILL[p.status]}`}>
                  {p.d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} {p.title}</span>))}
              {day.length > 3 && <span className="text-xs text-mute">+{day.length - 3} more</span>}
            </div>);
        })}
      </div>
    </>
  );
}
