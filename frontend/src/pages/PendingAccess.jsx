import { useState } from "react";
import { Clock, Loader2, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, fmt, Logo } from "../ui.jsx";

export default function PendingAccess() {
  const { user, setUser, toast } = useApp();
  const [checking, setChecking] = useState(false);

  const isSuspended = user.status === "suspended";

  const checkStatus = async () => {
    setChecking(true);
    try {
      const fresh = await api.me();
      setUser(fresh);
      if (fresh.role === "admin" || fresh.status === "approved") {
        toast("Your account has been approved.");
      } else if (fresh.status === "suspended") {
        toast("Your account is currently suspended.", "error");
      } else {
        toast("Still waiting for administrator approval.", "info");
      }
    } catch (e) {
      if (e.status === 401) setUser(null);
      else toast(e.message, "error");
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setUser(null);
    toast("Signed out.", "info");
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="border-b border-line/80 bg-bg/90 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1140px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-ink">
            <Logo s={22} />
            <span>Reelclock</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-mute transition-colors hover:text-ink"
          >
            <LogOut size={14} />
            <span>Log out</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[540px] flex-1 items-center px-4 py-12 sm:px-6">
        <section className="panel w-full animate-pageEnter overflow-hidden">
          <div className="border-b border-line px-5 py-6 sm:px-7">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg ${
                  isSuspended ? "text-bad" : "text-warn"
                }`}
              >
                {isSuspended ? <ShieldAlert size={17} /> : <Clock size={17} />}
              </span>
              <Badge s={user.status} />
            </div>

            <h1 className="mt-5 text-[22px] font-medium tracking-[-0.02em] text-ink">
              {isSuspended ? "Account suspended" : "Awaiting approval"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-mute">
              {isSuspended
                ? "Your access to Reelclock has been paused by an administrator. Contact your administrator if you believe this is a mistake."
                : "Your account is registered and in the approval queue. Once an administrator approves your account, you can connect channels and schedule videos."}
            </p>
          </div>

          <div className="grid grid-cols-1 divide-y divide-line border-b border-line bg-bg/40 text-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="px-5 py-3.5 sm:px-7">
              <div className="text-subtle">Username</div>
              <div className="mt-1 truncate font-mono text-sm text-ink">{user.username}</div>
            </div>
            <div className="px-5 py-3.5 sm:px-7">
              <div className="text-subtle">Registered</div>
              <div className="mt-1 font-mono text-sm text-ink">
                {user.created_at
                  ? fmt(user.created_at, { day: "numeric", month: "short", year: "numeric" })
                  : "—"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7">
            <button type="button" onClick={handleLogout} className="btn-ghost btn-sm">
              <LogOut size={13} />
              Sign out
            </button>
            <button
              type="button"
              onClick={checkStatus}
              disabled={checking}
              className="btn btn-sm"
            >
              {checking ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              Check status
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
