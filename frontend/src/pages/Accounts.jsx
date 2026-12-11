import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { FB, YT } from "../ui.jsx";

function Card({ icon, name, sub, on, href, platform, label, off }) {
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3.5">{icon}<div><b>{name}</b><div className="text-sm text-mute">{sub}</div></div></div>
      {on ? <button className="btn btn-ghost btn-sm" onClick={() => off(platform)}>Disconnect</button> : <a href={href} className="btn">{label}</a>}
    </section>
  );
}

export default function Accounts() {
  const { user, setUser } = useApp(), [q] = useSearchParams();
  const off = async (p) => { try { setUser(await api.disconnect(p)); } catch (e) { alert(e.message); } };
  return (
    <>
      <div className="mb-6"><h1 className="text-[30px] font-bold tracking-tight">Accounts</h1><div className="text-sm text-mute">Connect once. Reelclock posts on your behalf.</div></div>
      <div className="grid max-w-[640px] gap-5">
        {q.get("connected") && <div role="status" className="rounded-lg bg-ok/15 px-4 py-3 font-semibold text-ok">{q.get("connected")} connected.</div>}
        {q.get("error") && <div role="alert" className="rounded-lg bg-bad/15 px-4 py-3 font-semibold text-bad">{q.get("error")}</div>}
        <Card icon={<YT s={26} />} name="YouTube" sub={user.youtube ? "Channel connected" : "Not connected"} on={user.youtube} href="/connect/google" platform="youtube" label="Connect YouTube" off={off} />
        <Card icon={<FB s={30} />} name="Facebook Page" sub={user.facebook ? user.fb_page_name || "Page connected" : "Not connected"} on={user.facebook} href="/connect/facebook" platform="facebook" label="Connect Facebook" off={off} />
        <p className="text-sm text-mute">You need a YouTube channel, and to be an admin of a Facebook Page. Personal Facebook profiles are not supported.</p>
      </div>
    </>
  );
}
