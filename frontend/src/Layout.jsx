import { NavLink, Outlet } from "react-router-dom";
import { useApp } from "./ctx.js";
import { api } from "./api.js";
import { Logo } from "./ui.jsx";

const NAV = [["/", "Schedule"], ["/calendar", "Calendar"], ["/accounts", "Accounts"]];
export default function Layout() {
  const { user, setUser } = useApp();
  const out = async () => { await api.logout().catch(() => {}); setUser(null); };
  return (
    <div className="min-h-screen md:grid md:grid-cols-[230px_1fr]">
      <aside className="flex flex-wrap items-center gap-1 bg-night p-3 text-[#9aa7bd] md:sticky md:top-0 md:h-screen md:flex-col md:items-stretch md:p-4 md:pt-7">
        <div className="flex items-center gap-3 pr-2 text-lg font-bold text-white md:px-3 md:pb-6 md:text-[21px]"><Logo />Reelclock</div>
        <nav className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:flex-col">
          {NAV.map(([to, l]) => (
            <NavLink key={to} to={to} end
              className={({ isActive }) => `whitespace-nowrap rounded-lg border-b-[3px] px-3.5 py-2.5 font-semibold md:border-b-0 md:border-l-4 ${isActive ? "border-[#7b8dff] bg-night2 text-white" : "border-transparent hover:text-white"}`}>{l}</NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2.5 rounded-xl p-1.5 font-semibold text-white md:ml-0 md:mt-auto md:bg-night2 md:p-3">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-accent">{user.username[0].toUpperCase()}</span>
          <div className="leading-tight">{user.username}
            <button onClick={out} className="block text-[13px] font-normal text-[#9aa7bd] hover:text-white">Log out</button></div>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-[1100px] p-4 md:p-9"><Outlet /></main>
    </div>
  );
}
