import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  HardDrive,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCw,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  Unlink,
  UserPlus,
  X,
} from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, FB, fmt, PageHead, Plats, relTime, VideoTile, YT } from "../ui.jsx";

function ModalFrame({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fadeIn items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-modalIn rounded-xl border border-line bg-panel shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-base font-medium text-ink">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-mute">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-mute transition-colors hover:bg-elev hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function CreateUserModal({ onClose, onCreated }) {
  const { toast } = useApp();
  const [f, setF] = useState({ username: "", password: "", role: "user", status: "approved" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const created = await api.adminCreateUser({
        username: f.username,
        password: f.password,
        role: f.role,
        status: f.role === "admin" ? "approved" : f.status,
      });
      toast(`Created user "${created.username}".`);
      await onCreated();
      onClose();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <ModalFrame
      title="Add user"
      subtitle="Create an account directly with chosen role and access status."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        {err && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-bad/30 bg-bad/10 px-3 py-2.5 text-xs font-medium text-bad"
          >
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-words">{err}</span>
          </div>
        )}

        <div>
          <label className="lbl" htmlFor="new-u">
            Username
          </label>
          <input
            id="new-u"
            className="inp"
            value={f.username}
            onChange={(e) => setF({ ...f, username: e.target.value })}
            placeholder="e.g. alex.media"
            required
            autoFocus
          />
          <p className="mt-1 text-[11px] text-subtle">3–32 characters: letters, numbers, ., _, -</p>
        </div>

        <div>
          <label className="lbl" htmlFor="new-p">
            Temporary password
          </label>
          <input
            id="new-p"
            type="password"
            className="inp"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            placeholder="At least 6 characters"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="lbl" htmlFor="new-role">
              Role
            </label>
            <select
              id="new-role"
              className="inp"
              value={f.role}
              onChange={(e) => {
                const role = e.target.value;
                setF({ ...f, role, status: role === "admin" ? "approved" : f.status });
              }}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="lbl" htmlFor="new-status">
              Access
            </label>
            <select
              id="new-status"
              className="inp"
              value={f.role === "admin" ? "approved" : f.status}
              disabled={f.role === "admin"}
              onChange={(e) => setF({ ...f, status: e.target.value })}
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
            Create user
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

function ResetPasswordModal({ target, onClose, onSaved }) {
  const { toast } = useApp();
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api.adminUpdateUser(target.id, { password });
      toast(`Password updated for "${target.username}".`);
      await onSaved();
      onClose();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <ModalFrame
      title={`Reset password`}
      subtitle={`Set a new password for ${target.username}.`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        {err && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-bad/30 bg-bad/10 px-3 py-2.5 text-xs font-medium text-bad"
          >
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span className="min-w-0 break-words">{err}</span>
          </div>
        )}

        <div>
          <label className="lbl" htmlFor="reset-pw">
            New password
          </label>
          <input
            id="reset-pw"
            type="password"
            className="inp"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            required
            autoFocus
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn" disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
            Save password
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

function UserRow({ u, isSelf, onRefresh, onResetPassword }) {
  const { toast, confirm } = useApp();
  const [busy, setBusy] = useState(null);

  const run = async (key, fn, successMsg) => {
    setBusy(key);
    try {
      await fn();
      await onRefresh();
      if (successMsg) toast(successMsg);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const handleStatus = (status) => {
    const label = status === "approved" ? `Approved "${u.username}".` : `Suspended "${u.username}".`;
    return run(`status:${status}`, () => api.adminUpdateUser(u.id, { status }), label);
  };

  const handleRole = async () => {
    const nextRole = u.role === "admin" ? "user" : "admin";
    const ok = await confirm({
      title: nextRole === "admin" ? `Grant admin access to ${u.username}?` : `Remove admin access from ${u.username}?`,
      message:
        nextRole === "admin"
          ? "Admins can approve or suspend accounts, reset passwords, and manage all scheduled videos."
          : "This user will become a standard approved user without access to the Admin panel.",
      confirmLabel: nextRole === "admin" ? "Make admin" : "Remove admin",
    });
    if (!ok) return;
    await run(
      "role",
      () => api.adminUpdateUser(u.id, { role: nextRole }),
      nextRole === "admin" ? `"${u.username}" is now an admin.` : `Removed admin role from "${u.username}".`
    );
  };

  const handleDisconnect = async (platform) => {
    const label = platform === "youtube" ? "YouTube" : "Facebook";
    const ok = await confirm({
      title: `Disconnect ${label} for ${u.username}?`,
      message: `Their ${label} tokens will be cleared immediately.`,
      confirmLabel: "Disconnect",
      danger: true,
    });
    if (!ok) return;
    await run(
      `dc:${platform}`,
      () => api.adminDisconnectUser(u.id, platform),
      `Disconnected ${label} for "${u.username}".`
    );
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete ${u.username}?`,
      message: `This permanently deletes the account and all ${u.post_counts?.total || 0} associated video(s).`,
      confirmLabel: "Delete user",
      danger: true,
    });
    if (!ok) return;
    await run("delete", () => api.adminDeleteUser(u.id), `Deleted user "${u.username}".`);
  };

  const counts = u.post_counts || { total: 0, scheduled: 0, done: 0, failed: 0 };
  const ytTitle = u.yt_channel?.title || "YouTube connected";
  const fbTitle = u.fb_page?.name || u.fb_page_name || "Facebook Page connected";

  return (
    <article className="flex flex-col gap-4 border-t border-line px-4 py-4 transition-colors duration-150 first:border-0 hover:bg-elev/30 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-bg font-mono text-xs font-medium uppercase text-ink">
            {u.username.slice(0, 2)}
          </span>
          <span className="truncate text-sm font-medium text-ink">{u.username}</span>
          {u.role === "admin" && (
            <span className="inline-flex items-center gap-1 rounded border border-line bg-elev px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-ink">
              Admin
            </span>
          )}
          {isSelf && (
            <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-subtle">
              You
            </span>
          )}
          <span className="ml-1">
            <Badge s={u.status} />
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
          <span>
            Joined{" "}
            {u.created_at
              ? fmt(u.created_at, { day: "numeric", month: "short", year: "numeric" })
              : "—"}
          </span>
          <span className="text-subtle">·</span>
          <span>
            Last active{" "}
            {u.last_login_at
              ? fmt(u.last_login_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
              : "never"}
          </span>
          <span className="text-subtle">·</span>
          <span className="font-mono text-[11px] text-ink/80">
            {counts.scheduled} queued · {counts.done} published
            {counts.failed > 0 ? ` · ${counts.failed} failed` : ""}
          </span>
        </div>

        {(u.youtube || u.facebook) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {u.youtube && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-bg px-2 py-1 text-xs text-mute">
                <YT s={12} />
                <span className="max-w-[180px] truncate text-ink/90">{ytTitle}</span>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleDisconnect("youtube")}
                  title={`Disconnect YouTube for ${u.username}`}
                  aria-label={`Disconnect YouTube for ${u.username}`}
                  className="ml-0.5 rounded p-0.5 text-subtle transition-colors hover:text-bad"
                >
                  {busy === "dc:youtube" ? (
                    <Loader2 size={11} className="animate-spin" />
                  ) : (
                    <Unlink size={11} />
                  )}
                </button>
              </span>
            )}
            {u.facebook && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-bg px-2 py-1 text-xs text-mute">
                <FB s={13} />
                <span className="max-w-[180px] truncate text-ink/90">{fbTitle}</span>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleDisconnect("facebook")}
                  title={`Disconnect Facebook for ${u.username}`}
                  aria-label={`Disconnect Facebook for ${u.username}`}
                  className="ml-0.5 rounded p-0.5 text-subtle transition-colors hover:text-bad"
                >
                  {busy === "dc:facebook" ? (
                    <Loader2 size={11} className="animate-spin" />
                  ) : (
                    <Unlink size={11} />
                  )}
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:justify-end">
        {u.status !== "approved" && (
          <button
            type="button"
            className="btn btn-sm"
            disabled={busy !== null}
            onClick={() => handleStatus("approved")}
          >
            {busy === "status:approved" ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
            Approve
          </button>
        )}

        {u.status === "approved" && !isSelf && (
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={busy !== null}
            onClick={() => handleStatus("suspended")}
          >
            {busy === "status:suspended" && <Loader2 size={12} className="animate-spin" />}
            Suspend
          </button>
        )}

        {!isSelf && (
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={busy !== null}
            onClick={handleRole}
            title={u.role === "admin" ? "Remove admin privileges" : "Grant admin privileges"}
          >
            {busy === "role" ? (
              <Loader2 size={12} className="animate-spin" />
            ) : u.role === "admin" ? (
              <ShieldOff size={12} />
            ) : (
              <Shield size={12} />
            )}
            <span>{u.role === "admin" ? "Remove admin" : "Make admin"}</span>
          </button>
        )}

        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elev hover:text-ink disabled:opacity-50"
          disabled={busy !== null}
          onClick={() => onResetPassword(u)}
          aria-label={`Reset password for ${u.username}`}
          title="Reset password"
        >
          <KeyRound size={14} />
        </button>

        {!isSelf && (
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elev hover:text-bad disabled:opacity-50"
            disabled={busy !== null}
            onClick={handleDelete}
            aria-label={`Delete ${u.username}`}
            title="Delete user"
          >
            {busy === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          </button>
        )}
      </div>
    </article>
  );
}

function AdminPostRow({ p, onRefresh }) {
  const { toast, confirm } = useApp();
  const [busy, setBusy] = useState(null);

  const handleRetry = async () => {
    setBusy("retry");
    try {
      await api.adminRetryPost(p.id);
      await onRefresh();
      toast(`Re-queued "${p.title}".`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: "Delete video?",
      message: `"${p.title}" (owned by ${p.owner_username || "unknown"}) will be permanently removed.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setBusy("delete");
    try {
      await api.adminDeletePost(p.id);
      await onRefresh();
      toast(`Deleted "${p.title}".`, "info");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const isUpcoming = p.status === "scheduled" || p.status === "posting";
  const resultEntries = Object.entries(p.results || {});

  return (
    <article className="group flex flex-col gap-3 border-t border-line px-4 py-4 transition-colors duration-150 first:border-0 hover:bg-elev/30 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <VideoTile size="sm" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-ink">{p.title}</span>
            <span className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-[11px] text-mute">
              @{p.owner_username || "unknown"}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-mute">
            <span>{fmt(p.publish_at)}</span>
            {isUpcoming && (
              <>
                <span className="text-subtle">·</span>
                <span className="font-mono text-[11px] text-ink/80">{relTime(p.publish_at)}</span>
              </>
            )}
            <span className="text-subtle">·</span>
            <Plats p={p.platforms} />
            {p.source === "drive" && (
              <>
                <span className="text-subtle">·</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
                  <HardDrive size={11} /> Drive
                </span>
              </>
            )}
          </div>

          {resultEntries.some(([, v]) => v.ok && v.link) && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {resultEntries
                .filter(([, v]) => v.ok && v.link)
                .map(([k, v]) => (
                  <a
                    key={k}
                    href={v.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium capitalize text-accent transition-opacity hover:opacity-80"
                  >
                    View on {k}
                    <ArrowUpRight size={12} />
                  </a>
                ))}
            </div>
          )}

          {resultEntries
            .filter(([, v]) => !v.ok && v.error)
            .map(([k, v]) => (
              <div key={k} className="mt-2 break-words text-xs text-bad">
                <span className="font-medium capitalize">{k}:</span> {v.error}
              </div>
            ))}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <Badge s={p.status} />

        {p.status !== "posting" && (
          <div className="flex items-center gap-1">
            {p.status === "failed" && (
              <button
                type="button"
                className="btn-secondary btn-sm mr-1"
                disabled={busy !== null}
                onClick={handleRetry}
              >
                {busy === "retry" ? <Loader2 size={12} className="animate-spin" /> : <RotateCw size={12} />}
                Retry
              </button>
            )}
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elev hover:text-bad disabled:opacity-50"
              disabled={busy !== null}
              onClick={handleDelete}
              aria-label={`Delete ${p.title}`}
              title="Delete video"
            >
              {busy === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function Admin() {
  const { user, setUser, loadPosts, toast } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState("");
  const [section, setSection] = useState("users");
  const [userFilter, setUserFilter] = useState("all");
  const [postFilter, setPostFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setErr("");
      try {
        const [overview, freshMe] = await Promise.all([
          api.adminOverview(),
          api.me().catch(() => null),
        ]);
        setData(overview);
        if (freshMe) setUser(freshMe);
      } catch (e) {
        setErr(e.message);
        toast(e.message, "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [setUser, toast]
  );

  useEffect(() => {
    if (user?.role === "admin") load();
  }, [user?.role, load]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([load({ silent: true }), loadPosts()]);
  }, [load, loadPosts]);

  const usersList = data?.users || [];
  const postsList = data?.posts || [];
  const stats = data?.stats || {
    total_users: 0,
    pending_users: 0,
    approved_users: 0,
    suspended_users: 0,
    admins: 0,
    connected_youtube: 0,
    connected_facebook: 0,
    total_posts: 0,
    scheduled_posts: 0,
    done_posts: 0,
    failed_posts: 0,
  };

  const filteredUsers = useMemo(() => {
    let list = usersList;
    if (userFilter === "pending") list = list.filter((u) => u.status === "pending");
    else if (userFilter === "approved") list = list.filter((u) => u.status === "approved");
    else if (userFilter === "suspended") list = list.filter((u) => u.status === "suspended");
    else if (userFilter === "admins") list = list.filter((u) => u.role === "admin");

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        (u.yt_channel?.title || "").toLowerCase().includes(q) ||
        (u.fb_page?.name || u.fb_page_name || "").toLowerCase().includes(q)
    );
  }, [usersList, userFilter, query]);

  const filteredPosts = useMemo(() => {
    let list = postsList;
    if (postFilter === "scheduled") list = list.filter((p) => p.status === "scheduled" || p.status === "posting");
    else if (postFilter === "done") list = list.filter((p) => p.status === "done");
    else if (postFilter === "failed") list = list.filter((p) => p.status === "failed");

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.owner_username || "").toLowerCase().includes(q)
    );
  }, [postsList, postFilter, query]);

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const userTabs = [
    { id: "all", label: "All", count: stats.total_users },
    { id: "pending", label: "Pending", count: stats.pending_users },
    { id: "approved", label: "Approved", count: stats.approved_users },
    { id: "suspended", label: "Suspended", count: stats.suspended_users },
    { id: "admins", label: "Admins", count: stats.admins },
  ];

  const postTabs = [
    { id: "all", label: "All", count: stats.total_posts },
    { id: "scheduled", label: "Scheduled", count: stats.scheduled_posts },
    { id: "done", label: "Published", count: stats.done_posts },
    { id: "failed", label: "Failed", count: stats.failed_posts },
  ];

  return (
    <>
      <PageHead
        eyebrow="Administration"
        title="Admin panel"
        sub="Approve signups, manage user access, and oversee scheduled uploads across all accounts."
      >
        <button
          type="button"
          className="btn-secondary"
          disabled={loading || refreshing}
          onClick={() => load({ silent: true })}
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
        <button type="button" className="btn" onClick={() => setShowCreate(true)}>
          <UserPlus size={14} />
          Add user
        </button>
      </PageHead>

      {err && !data && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad"
        >
          <AlertCircle size={15} />
          <span>{err}</span>
        </div>
      )}

      {/* Unified Hairline Metrics Strip */}
      <div className="panel mb-6 grid grid-cols-2 divide-y divide-line overflow-hidden sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <button
          type="button"
          onClick={() => {
            setSection("users");
            setUserFilter(userFilter === "pending" && section === "users" ? "all" : "pending");
          }}
          className={`min-w-0 p-4 text-left transition-colors duration-150 hover:bg-elev/40 sm:p-5 ${
            section === "users" && userFilter === "pending" ? "bg-elev/50" : ""
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-mute">
            <span>Pending approval</span>
            {stats.pending_users > 0 && <span className="h-1.5 w-1.5 rounded-full bg-warn" />}
          </div>
          <div
            className={`mt-2 font-mono text-2xl font-medium tracking-tight sm:text-3xl ${
              stats.pending_users > 0 ? "text-warn" : "text-ink"
            }`}
          >
            {stats.pending_users}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSection("users");
            setUserFilter("approved");
          }}
          className={`min-w-0 border-l border-line p-4 text-left transition-colors duration-150 hover:bg-elev/40 sm:border-l-0 sm:p-5 ${
            section === "users" && userFilter === "approved" ? "bg-elev/50" : ""
          }`}
        >
          <div className="text-xs font-medium text-mute">Approved users</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-medium tracking-tight text-ink sm:text-3xl">
              {stats.approved_users}
            </span>
            <span className="font-mono text-xs text-subtle">/ {stats.total_users}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSection("posts");
            setPostFilter("scheduled");
          }}
          className={`min-w-0 p-4 text-left transition-colors duration-150 hover:bg-elev/40 sm:p-5 ${
            section === "posts" && postFilter === "scheduled" ? "bg-elev/50" : ""
          }`}
        >
          <div className="text-xs font-medium text-mute">Scheduled queue</div>
          <div className="mt-2 font-mono text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            {stats.scheduled_posts}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSection("posts");
            setPostFilter(stats.failed_posts > 0 ? "failed" : "done");
          }}
          className={`min-w-0 border-l border-line p-4 text-left transition-colors duration-150 hover:bg-elev/40 sm:border-l-0 sm:p-5 ${
            section === "posts" && (postFilter === "failed" || postFilter === "done") ? "bg-elev/50" : ""
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-mute">
            <span>Published / Failed</span>
            {stats.failed_posts > 0 && <span className="h-1.5 w-1.5 rounded-full bg-bad" />}
          </div>
          <div className="mt-2 flex items-baseline gap-2 font-mono text-2xl font-medium tracking-tight sm:text-3xl">
            <span className="text-ink">{stats.done_posts}</span>
            <span className="text-base text-subtle">/</span>
            <span className={stats.failed_posts > 0 ? "text-bad" : "text-subtle"}>
              {stats.failed_posts}
            </span>
          </div>
        </button>
      </div>

      {/* Primary Section Switcher */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full border border-line bg-panel p-1">
          <button
            type="button"
            onClick={() => {
              setSection("users");
              setQuery("");
            }}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150 ${
              section === "users" ? "bg-elev text-ink" : "text-mute hover:text-ink"
            }`}
          >
            <span>Users</span>
            <span className="font-mono text-[11px] text-subtle">{stats.total_users}</span>
            {stats.pending_users > 0 && (
              <span className="rounded-full bg-warn/20 px-1.5 py-0.2 font-mono text-[10px] text-warn">
                {stats.pending_users} pending
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSection("posts");
              setQuery("");
            }}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150 ${
              section === "posts" ? "bg-elev text-ink" : "text-mute hover:text-ink"
            }`}
          >
            <span>All videos</span>
            <span className="font-mono text-[11px] text-subtle">{stats.total_posts}</span>
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-mute">
          <span className="inline-flex items-center gap-1.5">
            <YT s={12} />
            <span className="font-mono">{stats.connected_youtube}</span> connected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FB s={13} />
            <span className="font-mono">{stats.connected_facebook}</span> connected
          </span>
        </div>
      </div>

      {/* Main Directory / Queue Panel */}
      <section className="panel min-w-0 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="no-scrollbar flex items-center gap-4 overflow-x-auto">
            {(section === "users" ? userTabs : postTabs).map((t) => {
              const active = section === "users" ? userFilter === t.id : postFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => (section === "users" ? setUserFilter(t.id) : setPostFilter(t.id))}
                  className={`inline-flex shrink-0 items-center gap-1.5 py-1 text-[13px] font-medium transition-colors duration-150 ${
                    active ? "text-ink" : "text-mute hover:text-ink"
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="font-mono text-[11px] text-subtle">{t.count}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-60">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={section === "users" ? "Search users or channels…" : "Search title or @user…"}
              aria-label={section === "users" ? "Search users" : "Search videos"}
              className="inp py-1.5 pl-8 pr-7 text-sm sm:text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-subtle hover:text-ink"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {loading && !data ? (
          <div className="flex items-center justify-center gap-2 px-6 py-16 text-sm text-mute">
            <Loader2 size={16} className="animate-spin" />
            <span>Loading admin overview…</span>
          </div>
        ) : section === "users" ? (
          <div key={`users-${userFilter}`} className="animate-fadeIn">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((u) => (
                <UserRow
                  key={u.id}
                  u={u}
                  isSelf={u.id === user.id}
                  onRefresh={handleRefreshAll}
                  onResetPassword={setResetTarget}
                />
              ))
            ) : (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-mute">No users match this filter.</p>
                {(userFilter !== "all" || query) && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserFilter("all");
                      setQuery("");
                    }}
                    className="mt-2 text-xs font-medium text-ink underline underline-offset-4"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div key={`posts-${postFilter}`} className="animate-fadeIn">
            {filteredPosts.length > 0 ? (
              filteredPosts.map((p) => (
                <AdminPostRow key={p.id} p={p} onRefresh={handleRefreshAll} />
              ))
            ) : (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-mute">
                  {postsList.length === 0 ? "No videos have been scheduled yet." : "No videos match this filter."}
                </p>
                {(postFilter !== "all" || query) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPostFilter("all");
                      setQuery("");
                    }}
                    className="mt-2 text-xs font-medium text-ink underline underline-offset-4"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {showCreate && (
        <CreateUserModal onClose={() => setShowCreate(false)} onCreated={handleRefreshAll} />
      )}

      {resetTarget && (
        <ResetPasswordModal
          target={resetTarget}
          onClose={() => setResetTarget(null)}
          onSaved={handleRefreshAll}
        />
      )}
    </>
  );
}
