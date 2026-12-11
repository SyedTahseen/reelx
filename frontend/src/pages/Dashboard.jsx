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
    <article className="group flex flex-col gap-3.5 rounded-xl border-t border-line/70 px-2 py-4 transition-colors duration-200 ease-smooth first:border-0 first:pt-2 hover:bg-elev/30 sm:flex-row sm:items-center sm:gap-4 sm:px-3">
      {/* Top row on mobile: Thumbnail + Title/Meta */}
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <VideoTile id={p.id} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 truncate font-display text-[15px] font-semibold text-ink">
              {p.title}
            </h3>
            <Badge s={p.status} />
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-mute">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={12} className="shrink-0" />
              {fmt(p.publish_at)}
            </span>
            {isUpcoming && (
              <span className="rounded-full bg-warn/12 px-2 py-0.5 font-mono text-[10px] font-medium text-warn">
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
                  className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-accent transition hover:bg-accent/20"
                >
                  View on {k}
                  <ArrowUpRight size={11} />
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
                <span className="min-w-0 break-words">
                  <strong className="capitalize">{k}:</strong> {v.error}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Actions */}
      {p.status !== "posting" && (
        <div className="flex shrink-0 items-center justify-end gap-2 sm:self-center">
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
          <button
            type="button"
            className="btn-ghost btn-sm hover:border-bad/35 hover:bg-bad/10 hover:text-bad"
            disabled={busy !== null}
            onClick={handleDelete}
            aria-label={`Delete ${p.title}`}
            title="Delete video"
          >
            {busy === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span className="sm:hidden">Delete</span>
          </button>
        </div>
      )}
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
        eyebrow="Dashboard"
        title={`${hi}, ${name}`}
        sub="Here's what's scheduled to go out next across your connected channels."
      >
        <Link to="/calendar" className="btn-secondary">
          <CalendarDays size={15} />
          Calendar
        </Link>
        <Link to="/new" className="btn">
          <Plus size={15} strokeWidth={2.5} />
          New video
        </Link>
      </PageHead>

      {noAccounts && (
        <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-accent/35 bg-gradient-to-r from-[#11245c]/70 via-panel to-panel p-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent">
              <Sparkles size={17} />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-semibold text-ink">
                Connect a channel to start publishing
              </div>
              <p className="mt-0.5 text-xs text-mute">
                Link your YouTube channel or Facebook Page before scheduling your first video.
              </p>
            </div>
          </div>
          <Link to="/accounts" className="btn btn-sm shrink-0">
            Connect channels
            <ArrowUpRight size={13} />
          </Link>
        </div>
      )}

      {/* KPI Strip — 2 cols on mobile, 4 cols on desktop */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter(filter === "upcoming" ? "all" : "upcoming")}
          style={{ "--d": "40ms" }}
          className={`card card-hover min-w-0 animate-revealUp text-left ${
            filter === "upcoming" ? "ring-1 ring-warn/60" : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-mute">
              Scheduled
            </span>
            <Clock size={15} className="shrink-0 text-warn" />
          </div>
          <div className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {act.length}
          </div>
          <div className="mt-1 truncate text-xs text-mute">Queued &amp; uploading</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "done" ? "all" : "done")}
          style={{ "--d": "90ms" }}
          className={`card card-hover min-w-0 animate-revealUp text-left ${
            filter === "done" ? "ring-1 ring-ok/60" : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-mute">
              Published
            </span>
            <CheckCircle2 size={15} className="shrink-0 text-ok" />
          </div>
          <div className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {doneList.length}
          </div>
          <div className="mt-1 truncate text-xs text-mute">Successfully live</div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "failed" ? "all" : "failed")}
          style={{ "--d": "140ms" }}
          className={`card card-hover min-w-0 animate-revealUp text-left ${
            filter === "failed" ? "ring-1 ring-bad/60" : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-mute">
              Attention
            </span>
            <AlertTriangle size={15} className="shrink-0 text-bad" />
          </div>
          <div className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {failedList.length}
          </div>
          <div className="mt-1 truncate text-xs text-mute">
            {failedList.length ? "Tap to review" : "All clear"}
          </div>
        </button>

        <div
          style={{ "--d": "190ms" }}
          className="card card-hover flex min-w-0 animate-revealUp flex-col justify-between bg-gradient-to-br from-[#122254]/80 via-panel to-panel"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-accent">
              Next up
            </span>
            <Film size={15} className="shrink-0 text-accent" />
          </div>
          {nextPost ? (
            <div className="mt-2.5 min-w-0">
              <div className="truncate font-display text-xl font-semibold text-ink sm:text-2xl">
                {relTime(nextPost.publish_at)}
              </div>
              <p className="mt-1 truncate text-xs text-mute" title={nextPost.title}>
                {nextPost.title}
              </p>
            </div>
          ) : (
            <div className="mt-2.5 min-w-0">
              <div className="font-display text-lg font-semibold text-ink">Queue empty</div>
              <Link
                to="/new"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                Schedule one <ArrowUpRight size={12} />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Main Responsive Split */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
        {/* Publishing Queue */}
        <section className="card min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-ink">Upcoming &amp; recent</h2>
              <p className="text-xs text-mute">
                {posts.length} total video{posts.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search videos…"
                aria-label="Search videos by title"
                className="inp py-2 pl-9 pr-8 text-sm sm:text-xs"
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

          {/* Scrollable Filter Tabs */}
          <div className="no-scrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  filter === t.id
                    ? "bg-elev text-ink ring-1 ring-line"
                    : "text-mute hover:bg-elev/50 hover:text-ink"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    filter === t.id ? "bg-accent/20 text-accent" : "bg-bg text-mute"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <div key={filter} className="mt-3 animate-panelSwap">
            {visiblePosts.length > 0 ? (
              visiblePosts.map((p) => <QueueRow key={p.id} p={p} reload={loadPosts} />)
            ) : posts.length === 0 ? (
              <div className="mt-2 flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-bg/50 px-5 py-12 text-center">
                <Film size={24} className="text-mute" />
                <h3 className="mt-3 font-display text-base font-semibold text-ink">
                  Nothing scheduled yet
                </h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-mute">
                  Upload your first video, pick YouTube or Facebook Page, and set the release time.
                </p>
                <Link to="/new" className="btn btn-sm mt-5">
                  <Plus size={14} />
                  Schedule first video
                </Link>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className="text-sm text-mute">No videos match your filter.</p>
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
        <div className="grid min-w-0 gap-6">
          {/* Connected Channels */}
          <section className="card min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">Connected accounts</h2>
              <Link to="/accounts" className="text-xs font-medium text-accent hover:underline">
                Manage
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {[
                {
                  name: "YouTube",
                  icon: <YT s={18} />,
                  on: user.youtube,
                  sub: user.youtube ? "Channel connected" : "Not connected",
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
                  className="flex items-center gap-3 rounded-xl border border-line/80 bg-bg/70 p-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-panel">
                    {ch.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">{ch.name}</div>
                    <div className="truncate text-xs text-mute">{ch.sub}</div>
                  </div>
                  {ch.on ? (
                    <Badge s="connected" />
                  ) : (
                    <a href={ch.href} className="btn btn-sm shrink-0">
                      Connect
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Weekly Cadence */}
          <section className="card min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold text-ink">This week</h2>
                <p className="text-xs text-mute">
                  {weekTotal} video{weekTotal === 1 ? "" : "s"} Mon–Sun
                </p>
              </div>
              <Link
                to="/calendar"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                Calendar
                <ArrowUpRight size={13} />
              </Link>
            </div>

            <div className="mt-6 flex h-36 items-end gap-2">
              {week.map((n, i) => {
                const isToday = i === todayIdx;
                const pctHeight = n === 0 ? 10 : Math.max(22, Math.round((n / maxBar) * 100));
                return (
                  <div
                    key={DAYS[i]}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        n > 0 ? "text-ink" : "text-mute/40"
                      }`}
                    >
                      {n}
                    </span>
                    <div className="flex h-24 w-full items-end">
                      <div
                        title={`${DAYS[i]}: ${n} video(s)`}
                        style={{ height: `${pctHeight}%`, "--d": `${120 + i * 55}ms` }}
                        className={`w-full origin-bottom animate-barRise rounded-md transition-all duration-300 ease-smooth ${
                          isToday
                            ? "bg-gradient-to-t from-[#1f4ce0] to-[#4f95ff]"
                            : n > 0
                            ? "bg-accent/45 hover:bg-accent/70"
                            : "bg-elev"
                        }`}
                      />
                    </div>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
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
