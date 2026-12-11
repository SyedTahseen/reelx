import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Logo } from "../ui.jsx";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { toast } = useApp();
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [f, setF] = useState({ username: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .adminMe()
      .then((res) => {
        setConfigured(res.configured !== false);
        if (res.authenticated) {
          navigate("/admin", { replace: true });
        } else {
          setChecking(false);
        }
      })
      .catch(() => setChecking(false));
  }, [navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api.adminLogin(f);
      toast("Signed in to Admin.");
      navigate("/admin", { replace: true });
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg px-6">
        <div className="flex items-center gap-2.5 text-sm font-medium text-mute">
          <Logo s={22} />
          <span>Reelclock Admin</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="border-b border-line/80 bg-bg/90 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-[1040px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5 text-[14px] font-semibold tracking-[-0.01em] text-ink">
            <Logo s={20} />
            <span>Reelclock</span>
            <span className="rounded border border-line bg-elev px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-mute">
              Admin
            </span>
          </div>

          <Link
            to="/login"
            className="text-xs font-medium text-mute transition-colors hover:text-ink"
          >
            User sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[420px] flex-1 items-center px-4 py-12 sm:px-6">
        <form
          onSubmit={submit}
          className="panel w-full animate-pageEnter p-6 sm:p-7"
        >
          <div className="mb-6">
            <div className="eyebrow">Administrator</div>
            <h1 className="mt-2 text-[22px] font-medium tracking-[-0.02em] text-ink">
              Admin sign in
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-mute">
              Sign in with your administrator credentials to manage accounts and approvals.
            </p>
          </div>

          {!configured && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2.5 text-xs leading-relaxed text-warn"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>
                Admin login is not configured. Set <code className="font-mono">ADMIN_USERNAME</code> and{" "}
                <code className="font-mono">ADMIN_PASSWORD</code> in your environment variables.
              </span>
            </div>
          )}

          {err && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-lg border border-bad/30 bg-bad/10 px-3 py-2.5 text-xs font-medium text-bad"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span className="min-w-0 break-words">{err}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="lbl" htmlFor="admin-u">
                Username
              </label>
              <input
                id="admin-u"
                className="inp"
                value={f.username}
                onChange={(e) => setF({ ...f, username: e.target.value })}
                required
                autoFocus
                autoComplete="username"
              />
            </div>

            <div>
              <label className="lbl" htmlFor="admin-p">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-p"
                  type={showPw ? "text" : "password"}
                  className="inp pr-10"
                  value={f.password}
                  onChange={(e) => setF({ ...f, password: e.target.value })}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-mute transition-colors hover:text-ink"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>

          <button className="btn mt-6 w-full" disabled={busy || !configured}>
            {busy ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
