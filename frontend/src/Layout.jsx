import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarDays, LayoutDashboard, Link2, LogOut, Plus } from "lucide-react";
import { useApp } from "./ctx.js";
import { api } from "./api.js";
import { Logo } from "./ui.jsx";

const NAV_ITEMS = [
  { to: "/", label: "Schedule", icon: LayoutDashboard, end: true },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/accounts", label: "Accounts", icon: Link2 },
];

export default function Layout() {
  const { user, setUser, posts, toast } = useApp();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const activeCount = posts.filter((p) => p.status === "scheduled" || p.status === "posting").length;

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
    toast("Signed out of Reelclock.", "info");
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Clean Pipe-inspired Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl transition-colors duration-200">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Left: Brand + Desktop Links */}
          <div className="flex min-w-0 items-center gap-7 lg:gap-10">
            <Link
              to="/"
              className="group flex shrink-0 items-center gap-2.5 font-display text-[17px] font-bold tracking-tight text-ink transition-opacity duration-200 hover:opacity-90"
            >
              <span className="transition-transform duration-300 ease-smooth group-hover:scale-105">
                <Logo s={26} />
              </span>
              <span>Reelclock</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
              {NAV_ITEMS.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-200 ease-smooth ${
                      isActive ? "bg-elev text-ink shadow-sm" : "text-mute hover:bg-elev/40 hover:text-ink"
                    }`
                  }
                >
                  <span>{label}</span>
                  {to === "/" && activeCount > 0 && (
                    <span className="rounded-full bg-accent/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent transition-transform duration-200">
                      {activeCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right: User + Log out + Primary CTA */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
            <span className="hidden max-w-[140px] truncate text-sm text-mute lg:inline">
              {user.username}
            </span>
            <span aria-hidden className="hidden h-4 w-px bg-line lg:inline-block" />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium text-mute transition-all duration-200 ease-smooth hover:bg-elev/70 hover:text-ink sm:px-3"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={15} className="md:hidden" />
              <span className="hidden md:inline">Log out</span>
            </button>
            <Link to="/new" className="btn btn-sm sm:min-h-[38px] sm:px-4 sm:text-[13px]">
              <Plus size={14} strokeWidth={2.5} />
              <span>New</span>
              <span className="hidden sm:inline">video</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content — smooth page transition on every route change */}
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-9 md:pb-16 lg:px-10 lg:pt-12">
        <div key={pathname} className="animate-pageEnter">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (only on < md) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition-all duration-200 ease-smooth active:scale-95 ${
                  isActive ? "text-ink" : "text-mute hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200 ease-smooth ${
                      isActive ? "scale-105 bg-elev text-white" : ""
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
