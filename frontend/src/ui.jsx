import { useEffect } from "react";
import { AlertCircle, CheckCircle2, Info, Play as PlayIcon, X } from "lucide-react";

export const fmt = (
  u,
  o = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }
) => new Date(u + "Z").toLocaleString([], o);

export function relTime(utcStr) {
  const diff = new Date(utcStr + "Z").getTime() - Date.now();
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  if (mins < 1) return diff >= 0 ? "in <1m" : "just now";
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  const days = Math.floor(hrs / 24);
  const remH = hrs % 24;
  let txt;
  if (days >= 1) txt = remH ? `${days}d ${remH}h` : `${days}d`;
  else if (hrs >= 1) txt = remM ? `${hrs}h ${remM}m` : `${hrs}h`;
  else txt = `${mins}m`;
  return diff >= 0 ? `in ${txt}` : `${txt} ago`;
}

const TILE_STYLES = [
  "from-[#3047d4] via-[#4b6bff] to-[#1d2b7a]",
  "from-[#0f766e] via-[#14b8a6] to-[#0b3b3c]",
  "from-[#6d28d9] via-[#8b5cf6] to-[#34166b]",
  "from-[#c2410c] via-[#f97316] to-[#5a1e0a]",
  "from-[#0369a1] via-[#0ea5e9] to-[#0c2d48]",
];

export const tile = (id = "0000") =>
  `bg-gradient-to-br ${TILE_STYLES[parseInt(id.slice(-4), 16) % TILE_STYLES.length] || TILE_STYLES[0]}`;

export const Logo = ({ s = 32 }) => (
  <svg width={s} height={s} viewBox="0 0 36 36" aria-hidden="true" className="shrink-0">
    <defs>
      <linearGradient id="rc-logo-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6c8eff" />
        <stop offset="100%" stopColor="#3c59ee" />
      </linearGradient>
    </defs>
    <rect width="36" height="36" rx="10" fill="url(#rc-logo-grad)" />
    <rect x="0.75" y="0.75" width="34.5" height="34.5" rx="9.25" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1.5" />
    <circle cx="18" cy="18" r="9.5" fill="none" stroke="#ffffff" strokeWidth="2.3" strokeOpacity="0.95" />
    <path d="M18 18v-5.5M18 18l4.5 2.2" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" fill="none" />
  </svg>
);

export const YT = ({ s = 18 }) => (
  <svg width={Math.round(s * 1.4)} height={s} viewBox="0 0 28 20" aria-label="YouTube" className="shrink-0">
    <rect width="28" height="20" rx="5.5" fill="#ff2424" />
    <path d="M11.2 5.7v8.6l7.8-4.3z" fill="#fff" />
  </svg>
);

export const FB = ({ s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-label="Facebook" className="shrink-0">
    <circle cx="12" cy="12" r="12" fill="#1877f2" />
    <path
      d="M13.3 19.2v-6.4h2.15l.35-2.5H13.3V8.7c0-.72.25-1.22 1.28-1.22h1.32V5.22c-.23-.03-1.02-.1-1.94-.1-1.92 0-3.22 1.17-3.22 3.32v1.86H8.6v2.5h2.14v6.4h2.56z"
      fill="#fff"
    />
  </svg>
);

export const Play = ({ size = 18 }) => (
  <PlayIcon size={size} className="fill-white/90 text-white/90 translate-x-[1px]" aria-hidden="true" />
);

export function VideoTile({ id, size = "md" }) {
  const dims =
    size === "sm"
      ? "h-12 w-20 rounded-lg"
      : size === "lg"
      ? "aspect-video w-full rounded-xl"
      : "h-14 w-24 rounded-xl sm:h-[68px] sm:w-28";

  return (
    <div
      className={`relative grid flex-none place-items-center overflow-hidden border border-white/10 shadow-inner ${dims} ${tile(
        id
      )}`}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.45), transparent 55%), linear-gradient(135deg, transparent 48%, rgba(0,0,0,0.35) 100%)",
        }}
      />
      <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-black/30 backdrop-blur-sm ring-1 ring-white/25">
        <Play size={14} />
      </div>
    </div>
  );
}

const BADGE_CFG = {
  scheduled: { cls: "bg-warn/12 text-warn ring-warn/25", dot: "bg-warn", label: "Scheduled" },
  posting: { cls: "bg-accent/15 text-accent ring-accent/30", dot: "bg-accent animate-ping", label: "Publishing" },
  done: { cls: "bg-ok/12 text-ok ring-ok/25", dot: "bg-ok", label: "Published" },
  failed: { cls: "bg-bad/12 text-bad ring-bad/25", dot: "bg-bad", label: "Failed" },
  connected: { cls: "bg-ok/12 text-ok ring-ok/25", dot: "bg-ok", label: "Connected" },
  disconnected: { cls: "bg-elev text-mute ring-line", dot: "bg-mute/50", label: "Not linked" },
};

export function Badge({ s }) {
  const c = BADGE_CFG[s] || BADGE_CFG.scheduled;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ring-1 ring-inset ${c.cls}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {s === "posting" && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${c.dot.replace(" animate-ping", "")}`} />
      </span>
      {c.label}
    </span>
  );
}

export function Plats({ p = [], compact = false }) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {p.includes("youtube") && (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line/80 bg-elev/80 px-2 py-0.5 text-[11px] font-medium text-ink/90">
          <YT s={12} />
          {!compact && <span>YouTube</span>}
        </span>
      )}
      {p.includes("facebook") && (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line/80 bg-elev/80 px-2 py-0.5 text-[11px] font-medium text-ink/90">
          <FB s={13} />
          {!compact && <span>Facebook</span>}
        </span>
      )}
    </div>
  );
}

export const PageHead = ({ eyebrow, title, sub, children }) => (
  <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <div className="eyebrow">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        {eyebrow}
      </div>
      <h1 className="mt-2 break-words font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {title}
      </h1>
      {sub && <p className="mt-2 max-w-xl text-sm leading-relaxed text-mute sm:text-[15px]">{sub}</p>}
    </div>
    {children && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{children}</div>}
  </div>
);

export function ToastViewport({ toasts, dismiss }) {
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
    >
      {toasts.map((t) => {
        const Icon = t.type === "error" ? AlertCircle : t.type === "info" ? Info : CheckCircle2;
        const tone =
          t.type === "error"
            ? "border-bad/35 bg-[#1b1115]/95 text-ink"
            : t.type === "info"
            ? "border-accent/35 bg-[#111626]/95 text-ink"
            : "border-ok/35 bg-[#0f1c18]/95 text-ink";
        const iconTone =
          t.type === "error" ? "text-bad" : t.type === "info" ? "text-accent" : "text-ok";
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex animate-fadeUp items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md ${tone}`}
          >
            <Icon size={18} className={`mt-0.5 shrink-0 ${iconTone}`} />
            <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 text-mute transition hover:bg-white/10 hover:text-ink"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ConfirmDialog({ dialog, onClose }) {
  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, onClose]);

  if (!dialog) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={() => onClose(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-fadeUp rounded-2xl border border-line bg-panel p-6 shadow-2xl"
      >
        <h3 id="confirm-dialog-title" className="font-display text-lg font-bold text-ink">
          {dialog.title}
        </h3>
        {dialog.message && <p className="mt-2 text-sm leading-relaxed text-mute">{dialog.message}</p>}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button type="button" className="btn-ghost" onClick={() => onClose(false)}>
            {dialog.cancelLabel || "Cancel"}
          </button>
          <button
            type="button"
            className={dialog.danger ? "btn-danger" : "btn"}
            onClick={() => onClose(true)}
          >
            {dialog.confirmLabel || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
