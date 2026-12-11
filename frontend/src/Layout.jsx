import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarDays, LayoutList, Link2, LogOut, Plus, Shield } from "lucide-react";
import { useApp } from "./ctx.js";
import { api } from "./api.js";
import { Logo } from "./ui.jsx";

const BASE_NAV_ITEMS = [
  { to: "/", label: "Schedule", icon: LayoutList, end: true },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/accounts", label: "Accounts", icon: Link2 },
];

export default function Layout() {
  const { user, setUser, toast } = useApp();
  const { pathname } = useLocation();

  const navItems =
    user.role === "admin"
      ? [
          ...BASE_NAV_ITEMS,
          { to: "/admin", label: "Admin", icon: Shield, badge: user.pending_users_count || 0 },
        ]
      : BASE_NAV_ITEMS;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
    toast("Signed out.", "info");
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      {/* Top Bar — Pipe-inspired minimal editorial header */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1140px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-8 lg:gap-10">
            <Link
              to="/"
              className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-ink"
            >
              <Logo s={22} />
              <span>Reelclock</span>
            </Link>

            <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
              {navItems.map(({ to, label, end, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-150 ${
                      isActive ? "text-ink" : "text-mute hover:text-ink"
                    }`
                  }
                >
                  <span>{label}</span>
                  {badge > 0 && (
                    <span className="rounded-full bg-warn/20 px-1.5 py-0.5 font-mono text-[10px] leading-none text-warn">
                      {badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <span className="hidden max-w-[140px] truncate text-[13px] text-mute lg:inline">
              {user.username}
            </span>
            <span aria-hidden className="hidden h-3.5 w-px bg-line lg:inline-block" />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-mute transition-colors duration-150 hover:text-ink"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={15} className="md:hidden" />
              <span className="hidden md:inline">Log out</span>
            </button>
            <Link to="/new" className="btn-secondary btn-sm sm:min-h-[34px] sm:px-4">
              <Plus size={13} strokeWidth={2.2} />
              <span>New</span>
              <span className="hidden sm:inline">video</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pb-24 pt-7 sm:px-6 sm:pt-10 md:pb-14 lg:px-10 lg:pt-12">
        <div key={pathname} className="animate-pageEnter">
          <Outlet />
        </div>
      </main>

      {/* Quiet Footer (Desktop/Tablet) */}
      <footer className="hidden border-t border-line/70 md:block">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between px-6 py-6 text-xs text-subtle lg:px-10">
          <div className="flex items-center gap-2">
            <span className="font-medium text-mute">Reelclock</span>
            <span>·</span>
            <span>Scheduled video publishing for YouTube and Facebook</span>
          </div>
          <div className="flex items-center gap-5">
            {navItems.map(({ to, label }) => (
              <Link key={to} to={to} className="transition-colors hover:text-ink">
                {label}
              </Link>
            ))}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div
          className={`mx-auto grid max-w-md px-2 py-1 ${
            navItems.length === 4 ? "grid-cols-4" : "grid-cols-3"
          }`}
        >
          {navItems.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex min-h-[48px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 ${
                  isActive ? "text-ink" : "text-subtle hover:text-mute"
                }`
              }
            >
              <span className="relative">
                <Icon size={18} strokeWidth={1.8} />
                {badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-warn px-1 font-mono text-[9px] font-semibold text-night">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </span>
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
