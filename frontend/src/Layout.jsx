import { Link, NavLink, Outlet } from "react-router-dom";
import { useApp } from "./ctx.js";
import { api } from "./api.js";
import { Logo } from "./ui.jsx";

const NAV = [["/", "Schedule"], ["/calendar", "Calendar"], ["/accounts", "Accounts"]];
const pill = ({ isActive }) => `whitespace-nowrap rounded-full px-3.5 py-2 text-sm ${isActive ? "bg-line text-ink" : "text-mute hover:text-ink"}`;
export default function Layout() {
  const { user, setUser } = useApp();
  const out = async () => { await api.logout().catch(() => {}); setUser(null); };
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3 md:px-10">
          <Link to="/" className="flex items-center gap-2.5 font-bold"><Logo s={24} />Reelclock</Link>
          <nav className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
            {NAV.map(([to, l]) => <NavLink key={to} to={to} end className={pill}>{l}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm sm:gap-4">
            <span className="hidden max-w-[10rem] truncate text-mute sm:inline">{user.username}</span>
            <button onClick={out} className="py-2 text-mute hover:text-ink">Log out</button>
            <Link to="/new" className="btn btn-dark btn-sm">+ New<span className="hidden sm:inline">&nbsp;video</span></Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1100px] px-5 pb-16 pt-6 md:px-10"><Outlet /></main>
    </div>
  );
}
