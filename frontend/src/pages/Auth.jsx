import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Logo } from "../ui.jsx";

const STEPS = [["Connect", "Link your YouTube channel and Facebook Page once."],
  ["Schedule", "Upload a video and pick the exact time."], ["Relax", "It goes live automatically. Track every post."]];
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
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col bg-night p-6 text-white md:p-14">
        <div className="flex items-center gap-3 text-xl font-bold"><Logo />Reelclock</div>
        <h1 className="mt-8 text-3xl font-bold leading-tight md:mt-auto md:text-[42px]">Schedule once.<span className="block text-[#8fa0ff]">Post everywhere, on time.</span></h1>
        <p className="mt-4 max-w-md text-[#9aa7bd]">Plan your videos with friends and let Reelclock publish to YouTube and Facebook while you sleep.</p>
        <div className="mt-6 grid gap-4 md:mb-auto md:mt-7">
          {STEPS.map(([a, b], i) => (
            <div key={a} className="flex items-center gap-3.5 text-sm text-[#9aa7bd]">
              <i className="grid h-8 w-8 flex-none place-items-center rounded-full bg-night2 font-bold not-italic text-white">{i + 1}</i>
              <span><b className="block text-white">{a}</b>{b}</span></div>))}
        </div>
      </section>
      <section className="grid place-items-center p-6">
        <form onSubmit={submit} className="card w-full max-w-[400px] md:p-8">
          <h2 className="text-[28px] font-bold">{reg ? "Create your account" : "Welcome back"}</h2>
          <p className="text-sm text-mute">{reg ? "You need an invite code from a friend." : "Log in to manage your schedule."}</p>
          {err && <div role="alert" className="mt-4 rounded-lg bg-bad/15 px-3.5 py-2.5 text-sm font-semibold text-bad">{err}</div>}
          <label className="lbl" htmlFor="u">USERNAME</label>
          <input id="u" className="inp" value={f.username} onChange={set("username")} required autoFocus autoComplete="username" />
          <label className="lbl" htmlFor="p">PASSWORD</label>
          <input id="p" type="password" className="inp" value={f.password} onChange={set("password")} required autoComplete={reg ? "new-password" : "current-password"} />
          {reg && (<><label className="lbl" htmlFor="i">INVITE CODE</label><input id="i" className="inp" value={f.invite} onChange={set("invite")} required /></>)}
          <button className="btn mt-6 w-full py-3.5" disabled={busy}>{busy ? "Please wait…" : reg ? "Create account" : "Log in"}</button>
          <p className="mt-5 text-sm text-mute">{reg ? "Have an account? " : "New here? "}
            <Link to={reg ? "/login" : "/register"} className="font-bold text-accent">{reg ? "Log in" : "Create an account with your invite code"}</Link></p>
        </form>
      </section>
    </div>
  );
}
