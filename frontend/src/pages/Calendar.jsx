import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  RotateCw,
  Trash2,
} from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, PageHead, Plats, VideoTile } from "../ui.jsx";

const PILL = {
  scheduled: "bg-warn/15 text-warn border-warn/25",
  posting: "bg-accent/15 text-accent border-accent/30",
  done: "bg-ok/15 text-ok border-ok/25",
  failed: "bg-bad/15 text-bad border-bad/25",
};
const DOT = {
  scheduled: "bg-warn",
  posting: "bg-accent",
  done: "bg-ok",
  failed: "bg-bad",
};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hm = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const p2 = (n) => String(n).padStart(2, "0");
const isoDay = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

export default function Calendar() {
  const { posts, loadPosts, toast, confirm } = useApp();
  const [cur, setCur] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [sel, setSel] = useState(() => new Date());
  const [busyId, setBusyId] = useState(null);

  const move = (n) => setCur(new Date(cur.getFullYear(), cur.getMonth() + n, 1));
  const goToday = () => {
    const n = new Date();
    setCur(new Date(n.getFullYear(), n.getMonth(), 1));
    setSel(n);
  };

  const start = new Date(cur.getFullYear(), cur.getMonth(), 1 - ((cur.getDay() + 6) % 7));
  const todayStr = new Date().toDateString();
  const chosenStr = sel.toDateString();

  const evByDay = useMemo(() => {
    const map = new Map();
    posts.forEach((p) => {
      const d = new Date(p.publish_at + "Z");
      const key = d.toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push({ ...p, d });
    });
    map.forEach((list) => list.sort((a, b) => a.d - b.d));
    return map;
  }, [posts]);

  const on = (d) => evByDay.get(d.toDateString()) || [];
  const cells = Array.from(
    { length: 42 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
  );
  const selectedPosts = on(sel);

  const handleRetry = async (p) => {
    setBusyId(p.id);
    try {
      await api.retry(p.id);
      await loadPosts();
      toast(`"${p.title}" re-queued.`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p) => {
    const ok = await confirm({
      title: "Delete scheduled video?",
      message: `"${p.title}" will be permanently removed from your calendar.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setBusyId(p.id);
    try {
      await api.del(p.id);
      await loadPosts();
      toast(`Deleted "${p.title}".`, "info");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHead
        eyebrow="Calendar"
        title={cur.toLocaleString([], { month: "long", year: "numeric" })}
        sub="Select any day to review queued videos or schedule a new release."
      >
        <div className="flex items-center gap-1 rounded-full border border-line bg-panel p-1">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-mute transition hover:bg-elev hover:text-ink"
            aria-label="Previous month"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="rounded-full px-3 py-1 text-xs font-semibold text-ink transition hover:bg-elev"
            onClick={goToday}
          >
            Today
          </button>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-mute transition hover:bg-elev hover:text-ink"
            aria-label="Next month"
            onClick={() => move(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <Link to={`/new?date=${isoDay(sel)}`} className="btn">
          <Plus size={15} strokeWidth={2.5} />
          Schedule
        </Link>
      </PageHead>

      {/* Legend */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-mute">
        {[
          ["scheduled", "Scheduled"],
          ["posting", "Publishing"],
          ["done", "Published"],
          ["failed", "Failed"],
        ].map(([k, label]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${DOT[k]}`} />
            {label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.55fr_1fr]">
        {/* Month Grid */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-line shadow-card">
          <div
            key={`${cur.getFullYear()}-${cur.getMonth()}`}
            className="grid animate-panelSwap grid-cols-7 gap-px"
          >
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="bg-night py-2.5 text-center font-mono text-[11px] font-semibold uppercase tracking-wider text-mute"
              >
                <span className="sm:hidden">{d[0]}</span>
                <span className="hidden sm:inline">{d}</span>
              </div>
            ))}

            {cells.map((d) => {
              const dayPosts = on(d);
              const isOtherMonth = d.getMonth() !== cur.getMonth();
              const isToday = d.toDateString() === todayStr;
              const isSelected = d.toDateString() === chosenStr;

              return (
                <button
                  type="button"
                  key={+d}
                  onClick={() => setSel(d)}
                  aria-label={d.toDateString()}
                  className={`relative flex min-h-[56px] min-w-0 flex-col overflow-hidden p-1.5 text-left transition-all duration-150 ease-smooth sm:min-h-[96px] sm:p-2 ${
                    isOtherMonth ? "bg-bg text-mute/50" : "bg-panel text-ink hover:bg-elev/80"
                  } ${isSelected ? "z-10 bg-soft/45 ring-2 ring-inset ring-accent" : ""}`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 font-mono text-xs font-semibold ${
                        isToday ? "bg-accent text-white" : isSelected ? "text-accent" : ""
                      }`}
                    >
                      {d.getDate()}
                    </span>
                    {dayPosts.length > 0 && (
                      <span className="hidden font-mono text-[10px] text-mute sm:inline">
                        {dayPosts.length}
                      </span>
                    )}
                  </div>

                  {/* Mobile status dots */}
                  <div className="mt-1.5 flex flex-wrap gap-1 sm:hidden">
                    {dayPosts.slice(0, 4).map((p) => (
                      <span key={p.id} className={`h-1.5 w-1.5 rounded-full ${DOT[p.status]}`} />
                    ))}
                  </div>

                  {/* Tablet/Desktop pills */}
                  <div className="mt-1.5 hidden w-full min-w-0 space-y-1 sm:block">
                    {dayPosts.slice(0, 2).map((p) => (
                      <div
                        key={p.id}
                        title={`${hm(p.d)} — ${p.title}`}
                        className={`truncate rounded border px-1.5 py-0.5 text-[11px] font-medium ${PILL[p.status]}`}
                      >
                        <span className="opacity-75">{hm(p.d)}</span> {p.title}
                      </div>
                    ))}
                    {dayPosts.length > 2 && (
                      <div className="px-1 font-mono text-[10px] font-semibold text-mute">
                        +{dayPosts.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspector */}
        <section className="card min-w-0 xl:sticky xl:top-24">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 pb-4">
            <div className="min-w-0">
              <div className="eyebrow">Selected day</div>
              <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">
                {sel.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}
              </h2>
              <p className="mt-0.5 text-xs text-mute">
                {selectedPosts.length === 0
                  ? "No videos scheduled"
                  : `${selectedPosts.length} video${selectedPosts.length === 1 ? "" : "s"} scheduled`}
              </p>
            </div>
            <Link to={`/new?date=${isoDay(sel)}`} className="btn-secondary btn-sm shrink-0">
              <CalendarPlus size={14} />
              Add
            </Link>
          </div>

          <div key={chosenStr} className="mt-4 animate-panelSwap space-y-3">
            {selectedPosts.length > 0 ? (
              selectedPosts.map((p) => {
                const entries = Object.entries(p.results || {});
                return (
                  <div
                    key={p.id}
                    className="group rounded-xl border border-line/80 bg-bg/70 p-3.5 transition-colors duration-200 ease-smooth hover:border-mute/40"
                  >
                    <div className="flex items-start gap-3">
                      <VideoTile id={p.id} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-ink">{p.title}</div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-mute">
                          <Clock size={12} />
                          {hm(p.d)}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <Plats p={p.platforms} compact />
                      <Badge s={p.status} />
                    </div>

                    {entries.some(([, v]) => v.ok && v.link) && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {entries
                          .filter(([, v]) => v.ok && v.link)
                          .map(([k, v]) => (
                            <a
                              key={k}
                              href={v.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-accent hover:bg-accent/20"
                            >
                              {k} <ArrowUpRight size={11} />
                            </a>
                          ))}
                      </div>
                    )}

                    {entries
                      .filter(([, v]) => !v.ok && v.error)
                      .map(([k, v]) => (
                        <div
                          key={k}
                          className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-bad/10 px-2.5 py-1.5 text-[11px] text-bad"
                        >
                          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                          <span className="min-w-0 break-words">
                            <strong className="capitalize">{k}:</strong> {v.error}
                          </span>
                        </div>
                      ))}

                    {p.status !== "posting" && (
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-line/60 pt-2.5">
                        {p.status === "failed" && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            disabled={busyId === p.id}
                            onClick={() => handleRetry(p)}
                          >
                            {busyId === p.id ? <Loader2 size={12} className="animate-spin" /> : <RotateCw size={12} />}
                            Retry
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-ghost btn-sm hover:border-bad/35 hover:bg-bad/10 hover:text-bad"
                          disabled={busyId === p.id}
                          onClick={() => handleDelete(p)}
                        >
                          <Trash2 size={12} />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg/50 px-5 py-10 text-center">
                <CalendarPlus size={22} className="text-mute" />
                <p className="mt-2.5 text-sm font-semibold text-ink">Open day</p>
                <p className="mt-1 text-xs text-mute">Nothing scheduled on this date.</p>
                <Link to={`/new?date=${isoDay(sel)}`} className="btn btn-sm mt-4">
                  <Plus size={14} />
                  Schedule for {sel.toLocaleDateString([], { month: "short", day: "numeric" })}
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
