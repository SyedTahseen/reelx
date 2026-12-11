import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Film,
  Loader2,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, FB, fmt, PageHead, Plats, relTime, VideoTile, YT } from "../ui.jsx";

const ACTIVE = ["scheduled", "posting"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function QueueRow({ p, reload }) {
  const { toast, confirm } = useApp();
  const [busy, setBusy] = useState(null);

  const handleRetry = async () => {
    setBusy("retry");
    try {
      await api.retry(p.id);
      await reload();
      toast(`"${p.title}" re-queued for publishing.`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: "Delete scheduled video?",
      message: `"${p.title}" will be permanently removed from your queue and its uploaded file will be deleted.`,
      confirmLabel: "Delete video",
      danger: true,
    });
    if (!ok) return;
    setBusy("delete");
    try {
      await api.del(p.id);
      await reload();
      toast(`Deleted "${p.title}".`, "info");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const isUpcoming = ACTIVE.includes(p.status);
  const resultEntries = Object.entries(p.results || {});

  return (
    <article className="group flex flex-col gap-4 border-t border-line/60 py-4 transition first:border-0 first:pt-2 sm:flex-row sm:items-center">
      <VideoTile id={p.id} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate font-display text-[15px] font-bold text-ink">{p.title}</h3>
          <Badge s={p.status} />
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} className="text-mute/80" />
            {fmt(p.publish_at)}
          </span>
          {isUpcoming && (
            <span className="rounded-md bg-warn/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-warn">
              {relTime(p.publish_at)}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Plats p={p.platforms} />
          {resultEntries
            .filter(([, v]) => v.ok && v.link)
            .map(([k, v]) => (
              <a
                key={k}
                href={v.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-accent/30 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold capitalize text-accent transition hover:bg-accent/20"
              >
                View on {k}
                <ArrowUpRight size={12} />
              </a>
            ))}
        </div>

        {resultEntries
          .filter(([, v]) => !v.ok && v.error)
          .map(([k, v]) => (
            <div
              key={k}
              className="mt-2.5 flex items-start gap-2 rounded-lg border border-bad/25 bg-bad/10 px-3 py-2 text-xs text-bad"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span className="break-words">
                <strong className="capitalize">{k}:</strong> {v.error}
              </span>
            </div>
          ))}
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        {p.status === "failed" && (
          <button
            type="button"
            className="btn btn-sm"
            disabled={busy !== null}
            onClick={handleRetry}
          >
            {busy === "retry" ? <Loader2 size={13} className="animate-spin" /> : <RotateCw size={13} />}
            Retry
          </button>
        )}
        {p.status !== "posting" && (
          <button
            type="button"
            className="btn-ghost btn-sm hover:border-bad/30 hover:bg-bad/10 hover:text-bad"
            disabled={busy !== null}
            onClick={handleDelete}
            aria-label={`Delete ${p.title}`}
            title="Delete video"
          >
            {busy === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span className="sm:hidden">Delete</span>
          </button>
        )}
      </div>
    </article>
  );
}

export default function Dashboard() {
  const { user, posts, loadPosts } = useApp();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const act = useMemo(
    () => posts.filter((p) => ACTIVE.includes(p.status)).sort((a, b) => a.publish_at.localeCompare(b.publish_at)),
    [posts]
  );
  const doneList = useMemo(
    () => posts.filter((p) => p.status === "done").sort((a, b) => b.publish_at.localeCompare(a.publish_at)),
    [posts]
  );
  const failedList = useMemo(
    () => posts.filter((p) => p.status === "failed").sort((a, b) => b.publish_at.localeCompare(a.publish_at)),
    [posts]
  );

  const visiblePosts = useMemo(() => {
    let list;
    if (filter === "upcoming") list = act;
    else if (filter === "done") list = doneList;
    else if (filter === "failed") list = failedList;
    else {
      const past = posts
        .filter((p) => !ACTIVE.includes(p.status))
        .sort((a, b) => b.publish_at.localeCompare(a.publish_at));
      list = [...act, ...past];
    }
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((p) => p.title.toLowerCase().includes(q));
  }, [filter, query, posts, act, doneList, failedList]);

  const nextPost = act[0] || null;

  const h = new Date().getHours();
  const hi = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const name = user.username ? user.username[0].toUpperCase() + user.username.slice(1) : "Creator";

  // Weekly distribution (Mon..Sun of current week)
  const { week, maxBar, todayIdx, weekTotal } = useMemo(() => {
    const now = new Date();
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const counts = [0, 0, 0, 0, 0, 0, 0];
    posts.forEach((p) => {
      const d = new Date(p.publish_at + "Z");
      const i = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - mon) / 864e5);
      if (i >= 0 && i < 7) counts[i]++;
    });
    return {
      week: counts,
      maxBar: Math.max(1, ...counts),
      todayIdx: (now.getDay() + 6) % 7,
      weekTotal: counts.reduce((a, b) => a + b, 0),
    };
  }, [posts]);

  const noAccounts = !user.youtube && !user.facebook;

  const tabs = [
    { id: "all", label: "All", count: posts.length },
    { id: "upcoming", label: "Upcoming", count: act.length },
    { id: "done", label: "Published", count: doneList.length },
    { id: "failed", label: "Failed", count: failedList.length },
  ];

  return (
    <>
      <PageHead
        eyebrow="Studio Overview"
        title={`${hi}, ${name}`}
        sub="Monitor your publishing pipeline, live uploads, and connected channels at a glance."
      >
        <Link to="/calendar" className="btn-secondary">
          <CalendarDays size={16} />
          Calendar
        </Link>
        <Link to="/new" className="btn">
          <Plus size={16} strokeWidth={2.5} />
          New video
        </Link>
      </PageHead>

      {noAccounts && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/30 bg-gradient-to-r from-accent/15 via-accent2/10 to-panel p-4 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-ink">Connect a channel to start publishing</div>
              <p className="text-xs text-mute">Link your YouTube channel or Facebook Page before scheduling your first video.</p>
            </div>
          </div>
          <Link to="/accounts" className="btn btn-sm">
            Connect channels
            <ArrowUpRight size={14} />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter(filter === "upcoming" ? "all" : "upcoming")}
          className={`card group text-left transition hover:border-warn/40 ${
            filter === "upcoming" ? "ring-2 ring-warn/40" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-mute">Scheduled</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warn/12 text-warn">
              <Clock size={16} />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {act.length}
          </div>
          <div className="mt-1 text-xs text-mute">Queued &amp; uploading</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "done" ? "all" : "done")}
          className={`card group text-left transition hover:border-ok/40 ${
            filter === "done" ? "ring-2 ring-ok/40" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-mute">Published</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ok/12 text-ok">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {doneList.length}
          </div>
          <div className="mt-1 text-xs text-mute">Successfully live</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "failed" ? "all" : "failed")}
          className={`card group text-left transition hover:border-bad/40 ${
            filter === "failed" ? "ring-2 ring-bad/40" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-mute">Attention</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bad/12 text-bad">
              <AlertTriangle size={16} />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {failedList.length}
          </div>
          <div className="mt-1 text-xs text-mute">
            {failedList.length ? "Click to review errors" : "All systems clear"}
          </div>
        </button>

        <div className="card flex flex-col justify-between bg-gradient-to-br from-soft/90 via-panel to-panel">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">Next up</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <Film size={16} />
            </span>
          </div>
          {nextPost ? (
            <div className="mt-3">
              <div className="font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
                {relTime(nextPost.publish_at)}
              </div>
              <p className="mt-1 truncate text-xs text-mute" title={nextPost.title}>
                {nextPost.title}
              </p>
            </div>
          ) : (
            <div className="mt-3">
              <div className="font-display text-lg font-bold text-ink">Queue empty</div>
              <Link to="/new" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                Schedule a video <ArrowUpRight size={12} />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
        {/* Publishing Queue */}
        <section className="card">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Publishing queue</h2>
              <p className="text-xs text-mute">
                {posts.length} total video{posts.length === 1 ? "" : "s"} in your studio
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by title…"
                aria-label="Filter videos by title"
                className="inp py-2 pl-9 pr-8 text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute hover:text-ink"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === t.id
                    ? "bg-elev text-ink ring-1 ring-line"
                    : "text-mute hover:bg-elev/50 hover:text-ink"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    filter === t.id ? "bg-accent/20 text-accent" : "bg-bg/80 text-mute"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-3">
            {visiblePosts.length > 0 ? (
              visiblePosts.map((p) => <QueueRow key={p.id} p={p} reload={loadPosts} />)
            ) : posts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line/90 bg-bg/40 px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                  <Film size={22} />
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-ink">No videos scheduled yet</h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-mute">
                  Upload your first video, pick YouTube or Facebook Page, and set the exact release time.
                </p>
                <Link to="/new" className="btn btn-sm mt-5">
                  <Plus size={14} />
                  Schedule first video
                </Link>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-mute">No videos match this filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                  className="mt-2 text-xs font-semibold text-accent hover:underline"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Column */}
        <div className="grid gap-6">
          {/* Connected Channels */}
          <section className="card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Connected channels</h2>
              <Link to="/accounts" className="text-xs font-semibold text-accent hover:underline">
                Manage
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {[
                {
                  name: "YouTube",
                  icon: <YT s={18} />,
                  on: user.youtube,
                  sub: user.youtube ? "Channel ready for uploads" : "Not connected",
                  href: "/connect/google",
                },
                {
                  name: "Facebook Page",
                  icon: <FB s={20} />,
                  on: user.facebook,
                  sub: user.facebook ? user.fb_page_name || "Page connected" : "Not connected",
                  href: "/connect/facebook",
                },
              ].map((ch) => (
                <div
                  key={ch.name}
                  className="flex items-center gap-3 rounded-xl border border-line/70 bg-bg/60 p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line/80 bg-panel">
                    {ch.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">{ch.name}</div>
                    <div className="truncate text-xs text-mute">{ch.sub}</div>
                  </div>
                  {ch.on ? (
                    <Badge s="connected" />
                  ) : (
                    <a href={ch.href} className="btn-secondary btn-sm shrink-0">
                      Connect
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Weekly Cadence Chart */}
          <section className="card">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-ink">This week</h2>
                <p className="text-xs text-mute">
                  {weekTotal} video{weekTotal === 1 ? "" : "s"} scheduled Mon–Sun
                </p>
              </div>
              <Link to="/calendar" className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                Full view
                <ArrowUpRight size={13} />
              </Link>
            </div>

            <div className="mt-6 flex h-36 items-end gap-2">
              {week.map((n, i) => {
                const isToday = i === todayIdx;
                const pctHeight = n === 0 ? 10 : Math.max(22, Math.round((n / maxBar) * 100));
                return (
                  <div key={DAYS[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className={`font-mono text-[11px] font-semibold ${n > 0 ? "text-ink" : "text-mute/40"}`}>
                      {n}
                    </span>
                    <div className="flex h-24 w-full items-end">
                      <div
                        title={`${DAYS[i]}: ${n} video(s)`}
                        style={{ height: `${pctHeight}%` }}
                        className={`w-full rounded-lg transition-all duration-300 ${
                          isToday
                            ? "bg-gradient-to-t from-[#4a6ef5] to-[#7c9eff] shadow-glow"
                            : n > 0
                            ? "bg-accent/45 hover:bg-accent/65"
                            : "bg-elev"
                        }`}
                      />
                    </div>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                        isToday ? "bg-accent/15 text-accent" : "text-mute"
                      }`}
                    >
                      {DAYS[i][0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
