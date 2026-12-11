import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Logo } from "../ui.jsx";

const STEPS = [
  "Link your YouTube channel and Facebook Page once.",
  "Upload a video and pick the exact release time.",
  "It publishes automatically — track every live post.",
];

export default function Auth({ mode }) {
  const { setUser, toast } = useApp();
  const reg = mode === "register";
  const [f, setF] = useState({ username: "", password: "", invite: "" });
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const u = await (reg ? api.register(f) : api.login(f));
      setUser(u);
      toast(reg ? `Welcome to Reelclock, ${u.username}!` : `Welcome back, ${u.username}.`);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Pipe-inspired minimal top navigation */}
      <header className="mx-auto flex h-16 w-full max-w-[1160px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-2.5 font-display text-[17px] font-bold tracking-tight text-ink">
          <Logo s={26} />
          <span>Reelclock</span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            to={reg ? "/login" : "/register"}
            onClick={() => setErr("")}
            className="hidden text-sm font-medium text-mute transition hover:text-ink sm:inline"
          >
            {reg ? "Sign in" : "Create account"}
          </Link>
          <Link
            to={reg ? "/login" : "/register"}
            onClick={() => setErr("")}
            className="btn-secondary btn-sm"
          >
            {reg ? "Sign in" : "Get started"}
          </Link>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="mx-auto grid w-full max-w-[1160px] flex-1 grid-cols-1 items-center gap-10 px-4 pb-14 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-14">
        {/* Left Editorial Column */}
        <section className="min-w-0 animate-revealUp lg:col-span-5" style={{ "--d": "40ms" }}>
          <div className="eyebrow">{reg ? "Get started" : "Welcome back"}</div>
          <h1 className="mt-3.5 font-display text-[38px] font-semibold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[56px]">
            Schedule once.
            <br />
            Post everywhere.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-mute">
            Plan your videos ahead of time and let Reelclock publish straight to your YouTube channel
            and Facebook Page while you sleep.
          </p>

          <div className="mt-7">
            <Link
              to={reg ? "/login" : "/register"}
              onClick={() => setErr("")}
              className="btn"
            >
              {reg ? "Sign in instead" : "Create account"}
            </Link>
          </div>

          <ol className="mt-9 max-w-md space-y-3 border-t border-line/70 pt-7 text-sm text-mute">
            {STEPS.map((text, idx) => (
              <li
                key={text}
                style={{ "--d": `${120 + idx * 70}ms` }}
                className="flex animate-revealUp items-baseline gap-3.5"
              >
                <span className="font-mono text-xs font-semibold text-ink">0{idx + 1}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Right Floating White Form inside Blue Pedestal */}
        <div className="min-w-0 animate-revealUp lg:col-span-7" style={{ "--d": "110ms" }}>
          <div className="blue-pedestal">
            <form
              key={mode}
              onSubmit={submit}
              className="light-card relative z-10 mx-auto w-full max-w-[480px] animate-panelSwap rounded-2xl bg-white p-5 shadow-2xl sm:p-7 md:p-8"
            >
              <div className="mb-5">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111216]">
                  {reg ? "Create your account" : "Sign in"}
                </h2>
                <p className="mt-1 text-sm text-[#6b7280]">
                  {reg
                    ? "Enter your invite code from a teammate to join."
                    : "Manage your upcoming video schedule."}
                </p>
              </div>

              {err && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 break-words">{err}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="lbl" htmlFor="u">
                    Username*
                  </label>
                  <input
                    id="u"
                    className="inp"
                    placeholder="yourhandle"
                    value={f.username}
                    onChange={set("username")}
                    required
                    autoFocus
                    autoComplete="username"
                  />
                </div>

                <div>
                  <label className="lbl" htmlFor="p">
                    Password*
                  </label>
                  <div className="relative">
                    <input
                      id="p"
                      type={showPw ? "text" : "password"}
                      className="inp pr-10"
                      placeholder={reg ? "At least 6 characters" : "Enter your password"}
                      value={f.password}
                      onChange={set("password")}
                      required
                      autoComplete={reg ? "new-password" : "current-password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#6b7280] transition hover:text-[#111216]"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {reg && (
                  <div>
                    <label className="lbl" htmlFor="i">
                      Invite code*
                    </label>
                    <input
                      id="i"
                      className="inp"
                      placeholder="Invite code"
                      value={f.invite}
                      onChange={set("invite")}
                      required
                    />
                  </div>
                )}
              </div>

              <button className="btn mt-6 w-full py-3" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Please wait…
                  </>
                ) : reg ? (
                  "Create account"
                ) : (
                  "Submit"
                )}
              </button>

              <p className="mt-5 text-center text-xs text-[#6b7280]">
                {reg ? "Already have an account? " : "New here? "}
                <Link
                  to={reg ? "/login" : "/register"}
                  onClick={() => setErr("")}
                  className="font-semibold text-[#111216] underline underline-offset-2 hover:text-[#2563eb]"
                >
                  {reg ? "Sign in" : "Create an account with your invite code"}
                </Link>
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
