export const fmt = (u, o = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) =>
  new Date(u + "Z").toLocaleString([], o);
const TILES = ["bg-[#3b5bff]", "bg-[#12805c]", "bg-[#8b5cf6]", "bg-[#e0691a]", "bg-[#0e8fa8]"];
export const tile = (id) => TILES[parseInt(id.slice(-4), 16) % 5];
export const Logo = ({ s = 34 }) => (
  <svg width={s} height={s} viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="#2f4bff" />
    <circle cx="17" cy="17" r="9" fill="none" stroke="#fff" strokeWidth="2.4" />
    <path d="M17 17v-6M17 17l5 2" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg>
);
export const YT = ({ s = 20 }) => (
  <svg width={s * 1.4} height={s} viewBox="0 0 28 20" aria-label="YouTube"><rect width="28" height="20" rx="6" fill="#e62117" /><path d="M11 5.5v9l8-4.5z" fill="#fff" /></svg>
);
export const FB = ({ s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-label="Facebook"><circle cx="12" cy="12" r="12" fill="#1877f2" />
    <path d="M13.2 19v-6.2h2.1l.4-2.5h-2.5V8.7c0-.7.3-1.2 1.3-1.2h1.3V5.3c-.2 0-1-.1-1.9-.1-1.9 0-3.1 1.1-3.1 3.2v1.9H8.7v2.5h2.1V19z" fill="#fff" /></svg>
);
export const Play = () => (<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" opacity=".92" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>);
const BADGE = {
  scheduled: "text-warn bg-warn/15", posting: "text-accent bg-soft animate-pulse",
  done: "text-ok bg-ok/15", failed: "text-bad bg-bad/15", connected: "text-ok bg-ok/15",
};
export const Badge = ({ s }) => (<span className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold ${BADGE[s]}`}>{s}</span>);
export const Plats = ({ p }) => (
  <span className="inline-flex items-center gap-1.5">{p.includes("youtube") && <YT s={14} />}{p.includes("facebook") && <FB s={16} />}</span>
);
export const PageHead = ({ eyebrow, title, sub, children }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <div className="eyebrow">{eyebrow}</div>
      <h1 className="mt-3 break-words text-[34px] font-light leading-[1.05] tracking-tight sm:text-[40px] md:text-[56px]">{title}</h1>
      {sub && <p className="mt-4 max-w-md text-mute">{sub}</p>}
    </div>
    {children}
  </div>
);
