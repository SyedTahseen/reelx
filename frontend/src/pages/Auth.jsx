import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Logo } from "../ui.jsx";

const STEPS = ["Link your YouTube channel and Facebook Page once.", "Upload a video and pick the exact time.", "It goes live automatically. Track every post."];
export default function Auth({ mode }) {
  const { setUser } = useApp();
  const reg = mode === "register";
  const [f, setF] = useState({ username: "", password: "", invite: "" });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try { setUser(await (reg ? api.register(f) : api.login(f))); }
    catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-4 md:px-10">
        <div className="flex items-center gap-2.5 font-bold"><Logo s={24} />Reelclock</div>
        <Link to={reg ? "/login" : "/register"} className="btn btn-dark btn-sm">{reg ? "Log in" : "Create account"}</Link>
      </header>
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 pb-12 pt-6 md:px-10 lg:grid-cols-2 lg:gap-12 lg:pt-16">
        <section>
          <div className="eyebrow">{reg ? "Join Reelclock" : "Welcome back"}</div>
          <h1 className="mt-4 text-[36px] font-light leading-[1.05] tracking-tight sm:text-[48px] md:text-[68px]">Schedule once.<br />Post everywhere.</h1>
          <p className="mt-6 max-w-md text-mute">Plan your videos with friends and let Reelclock publish to YouTube and Facebook while you sleep.</p>
          <ol className="mt-8 grid max-w-md gap-3 text-sm text-mute">
            {STEPS.map((t, i) => <li key={t} className="flex gap-3"><span className="font-mono text-ink">0{i + 1}</span>{t}</li>)}
          </ol>
        </section>
        <div className="relative pb-10">
          <div aria-hidden className="absolute inset-x-0 bottom-0 top-20 rounded-3xl bg-gradient-to-b from-transparent via-[#16286e] to-[#5b8cff]" />
          <form onSubmit={submit} className="card light relative z-10 mx-auto w-[calc(100%-2rem)] max-w-md p-5 shadow-2xl sm:p-6 md:p-7">
            <h2 className="text-xl font-semibold">{reg ? "Create your account" : "Log in"}</h2>
            <p className="text-sm text-mute">{reg ? "You need an invite code from a friend." : "Manage your schedule."}</p>
            {err && <div role="alert" className="mt-4 rounded-md bg-bad/15 px-3 py-2 text-sm font-medium text-bad">{err}</div>}
            <label className="lbl" htmlFor="u">Username*</label>
            <input id="u" className="inp" value={f.username} onChange={set("username")} required autoFocus autoComplete="username" />
            <label className="lbl" htmlFor="p">Password*</label>
            <input id="p" type="password" className="inp" value={f.password} onChange={set("password")} required autoComplete={reg ? "new-password" : "current-password"} />
            {reg && (<><label className="lbl" htmlFor="i">Invite code*</label><input id="i" className="inp" value={f.invite} onChange={set("invite")} required /></>)}
            <button className="btn mt-6 w-full py-3" disabled={busy}>{busy ? "Please wait…" : reg ? "Create account" : "Log in"}</button>
            <p className="mt-5 text-center text-xs text-mute">{reg ? "Have an account? " : "New here? "}
              <Link to={reg ? "/login" : "/register"} className="font-semibold text-ink underline">{reg ? "Log in" : "Create an account with your invite code"}</Link></p>
          </form>
        </div>
      </div>
    </div>
  );
}
