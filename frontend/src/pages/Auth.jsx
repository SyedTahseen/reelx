import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Sparkles,
  User,
} from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { FB, Logo, YT } from "../ui.jsx";

const STEPS = [
  {
    num: "01",
    icon: Link2,
    title: "Link your channels once",
    desc: "Authorize your YouTube channel and Facebook Page securely.",
  },
  {
    num: "02",
    icon: CalendarClock,
    title: "Upload & pick your slot",
    desc: "Drop in a video up to 4 GB and choose the exact publish time.",
  },
  {
    num: "03",
    icon: CheckCircle2,
    title: "Hands-free publishing",
    desc: "Reelclock publishes automatically and tracks live post links.",
  },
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
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Subtle decorative grid backdrop */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink">
          <Logo s={30} />
          <span>Reelclock</span>
        </div>
        <Link to={reg ? "/login" : "/register"} className="btn-secondary btn-sm">
          {reg ? "Log in" : "Create account"}
          <ArrowRight size={14} />
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-12">
        {/* Left Editorial Hero */}
        <section className="animate-fadeUp">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
            <Sparkles size={12} />
            Video Publishing Studio
          </div>

          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[58px]">
            Schedule once.
            <br />
            <span className="bg-gradient-to-r from-[#7c9eff] via-[#9bb2ff] to-[#c4b5fd] bg-clip-text text-transparent">
              Publish everywhere.
            </span>
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-mute">
            Queue your videos ahead of time and let Reelclock publish straight to YouTube and Facebook
            Pages automatically — even while you sleep.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/80 px-3 py-1.5 text-xs font-semibold text-ink/90">
              <YT s={14} /> YouTube Channels
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel/80 px-3 py-1.5 text-xs font-semibold text-ink/90">
              <FB s={15} /> Facebook Pages
            </span>
          </div>

          <ol className="mt-9 grid max-w-lg gap-3">
            {STEPS.map(({ num, icon: Icon, title, desc }) => (
              <li
                key={num}
                className="flex items-start gap-3.5 rounded-2xl border border-line/70 bg-panel/60 p-3.5 backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                  <Icon size={17} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-accent">{num}</span>
                    <span className="text-sm font-semibold text-ink">{title}</span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-mute">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Right Elevated Studio Form Card */}
        <div className="relative animate-fadeUp">
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-accent/25 via-accent2/15 to-transparent blur-2xl"
          />

          <form
            onSubmit={submit}
            className="relative rounded-3xl border border-line bg-panel/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
          >
            {/* Segmented Mode Switcher */}
            <div className="mb-6 grid grid-cols-2 rounded-xl border border-line bg-bg/80 p-1">
              <Link
                to="/login"
                onClick={() => setErr("")}
                className={`rounded-lg py-2 text-center text-xs font-semibold transition ${
                  !reg ? "bg-elev text-ink shadow-sm ring-1 ring-line" : "text-mute hover:text-ink"
                }`}
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setErr("")}
                className={`rounded-lg py-2 text-center text-xs font-semibold transition ${
                  reg ? "bg-elev text-ink shadow-sm ring-1 ring-line" : "text-mute hover:text-ink"
                }`}
              >
                Create account
              </Link>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
              {reg ? "Join Reelclock" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm text-mute">
              {reg
                ? "Enter your details and invite code to get started."
                : "Sign in to manage your upcoming publishing queue."}
            </p>

            {err && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-bad/30 bg-bad/12 px-3.5 py-2.5 text-sm font-medium text-bad"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{err}</span>
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="lbl mt-0" htmlFor="u">
                  Username
                </label>
                <div className="relative">
                  <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
                  <input
                    id="u"
                    className="inp pl-10"
                    placeholder="yourhandle"
                    value={f.username}
                    onChange={set("username")}
                    required
                    autoFocus
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="lbl mt-0" htmlFor="p">
                  Password
                </label>
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
                  <input
                    id="p"
                    type={showPw ? "text" : "password"}
                    className="inp pl-10 pr-10"
                    placeholder={reg ? "At least 6 characters" : "••••••••"}
                    value={f.password}
                    onChange={set("password")}
                    required
                    autoComplete={reg ? "new-password" : "current-password"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-mute transition hover:text-ink"
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {reg && (
                <div>
                  <label className="lbl mt-0" htmlFor="i">
                    Invite code
                  </label>
                  <div className="relative">
                    <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
                    <input
                      id="i"
                      className="inp pl-10"
                      placeholder="Code from a friend"
                      value={f.invite}
                      onChange={set("invite")}
                      required
                    />
                  </div>
                </div>
              )}
            </div>

            <button className="btn mt-6 w-full py-3 text-sm" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {reg ? "Creating account…" : "Signing in…"}
                </>
              ) : (
                <>
                  {reg ? "Create account" : "Log in to studio"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <p className="mt-5 text-center text-xs text-mute">
              {reg ? "Already have an account? " : "New to Reelclock? "}
              <Link
                to={reg ? "/login" : "/register"}
                onClick={() => setErr("")}
                className="font-semibold text-ink underline decoration-line underline-offset-4 transition hover:text-accent"
              >
                {reg ? "Log in" : "Create an account"}
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
