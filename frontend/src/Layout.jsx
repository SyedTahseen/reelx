import { Link, NavLink, Outlet } from "react-router-dom";
import { CalendarDays, LayoutDashboard, Link2, LogOut, Plus, Radio } from "lucide-react";
import { useApp } from "./ctx.js";
import { api } from "./api.js";
import { Logo } from "./ui.jsx";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/accounts", label: "Accounts", icon: Link2 },
];

export default function Layout() {
  const { user, setUser, posts, toast } = useApp();

  const activeCount = posts.filter((p) => p.status === "scheduled" || p.status === "posting").length;
  const failedCount = posts.filter((p) => p.status === "failed").length;
  const connectedCount = (user.youtube ? 1 : 0) + (user.facebook ? 1 : 0);

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
    toast("Signed out of Reelclock.", "info");
  };

  const initials = (user.username || "U").slice(0, 2).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Desktop Studio Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-line/70 lg:bg-night/80 lg:backdrop-blur-xl">
        <div className="flex items-center justify-between px-5 pb-4 pt-6">
          <Link to="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink">
            <Logo s={30} />
            <span>Reelclock</span>
          </Link>
          <span
            title="Schedule syncs live every 5 seconds"
            className="inline-flex items-center gap-1 rounded-full border border-ok/25 bg-ok/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ok"
          >
            <Radio size={10} className="animate-pulse" />
            Live
          </span>
        </div>

        <div className="px-4 py-2">
          <Link to="/new" className="btn w-full py-2.5">
            <Plus size={16} strokeWidth={2.5} />
            Schedule video
          </Link>
        </div>

        <nav className="mt-4 flex-1 space-y-1 px-3" aria-label="Primary navigation">
          <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-mute/70">
            Studio
          </div>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-elev text-ink shadow-sm ring-1 ring-line"
                    : "text-mute hover:bg-panel hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    className={isActive ? "text-accent" : "text-mute transition group-hover:text-ink"}
                  />
                  <span className="flex-1">{label}</span>
                  {to === "/" && activeCount > 0 && (
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                      {activeCount}
                    </span>
                  )}
                  {to === "/" && activeCount === 0 && failedCount > 0 && (
                    <span className="rounded-full bg-bad/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-bad">
                      {failedCount}
                    </span>
                  )}
                  {to === "/accounts" && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        connectedCount === 2
                          ? "bg-ok/15 text-ok"
                          : connectedCount === 1
                          ? "bg-warn/15 text-warn"
                          : "bg-elev text-mute"
                      }`}
                    >
                      {connectedCount}/2
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Profile Footer */}
        <div className="border-t border-line/70 p-3.5">
          <div className="flex items-center gap-3 rounded-xl border border-line/60 bg-panel/70 p-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-accent/30 to-accent2/30 font-display text-xs font-bold text-ink ring-1 ring-accent/30">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{user.username}</div>
              <div className="truncate text-[11px] text-mute">
                {connectedCount === 0
                  ? "No channels linked"
                  : `${connectedCount} channel${connectedCount > 1 ? "s" : ""} active`}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="rounded-lg p-2 text-mute transition hover:bg-elev hover:text-ink"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-ink">
            <Logo s={26} />
            <span>Reelclock</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/new" className="btn btn-sm">
              <Plus size={14} strokeWidth={2.5} />
              New video
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="rounded-lg border border-line/80 bg-panel p-2 text-mute transition hover:text-ink"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-9">
        <div className="animate-fadeUp">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
                  isActive ? "text-accent" : "text-mute hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                      isActive ? "bg-accent/15" : ""
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
