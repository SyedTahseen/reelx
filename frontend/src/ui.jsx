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

export const Logo = ({ s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
    <rect width="32" height="32" rx="8" fill="#ffffff" />
    <circle cx="16" cy="16" r="8" fill="none" stroke="#0c0d0f" strokeWidth="2.4" />
    <path d="M16 16v-4.5M16 16l3.5 1.8" stroke="#0c0d0f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
  </svg>
);

export const YT = ({ s = 16 }) => (
  <svg width={Math.round(s * 1.4)} height={s} viewBox="0 0 28 20" aria-label="YouTube" className="shrink-0">
    <rect width="28" height="20" rx="5" fill="#e62117" />
    <path d="M11.2 5.7v8.6l7.8-4.3z" fill="#fff" />
  </svg>
);

export const FB = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-label="Facebook" className="shrink-0">
    <circle cx="12" cy="12" r="12" fill="#1877f2" />
    <path
      d="M13.3 19.2v-6.4h2.15l.35-2.5H13.3V8.7c0-.72.25-1.22 1.28-1.22h1.32V5.22c-.23-.03-1.02-.1-1.94-.1-1.92 0-3.22 1.17-3.22 3.32v1.86H8.6v2.5h2.14v6.4h2.56z"
      fill="#fff"
    />
  </svg>
);

export const IG = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-label="Instagram" className="shrink-0">
    <defs>
      <linearGradient id="ig-brand-grad" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#feda75" />
        <stop offset="30%" stopColor="#fa7e1e" />
        <stop offset="60%" stopColor="#d62976" />
        <stop offset="85%" stopColor="#962fbf" />
        <stop offset="100%" stopColor="#4f5bd5" />
      </linearGradient>
    </defs>
    <rect width="24" height="24" rx="6" fill="url(#ig-brand-grad)" />
    <rect x="4.6" y="4.6" width="14.8" height="14.8" rx="4.2" fill="none" stroke="#fff" strokeWidth="1.9" />
    <circle cx="12" cy="12" r="3.4" fill="none" stroke="#fff" strokeWidth="1.9" />
    <circle cx="16.3" cy="7.7" r="1.15" fill="#fff" />
  </svg>
);

export const TT = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-label="TikTok" className="shrink-0">
    <rect width="24" height="24" rx="6" fill="#090a0c" />
    <path
      d="M15.6 6.2c.7.9 1.7 1.5 2.9 1.6v2.3c-1.1 0-2.1-.3-3-.9v4.5a4.6 4.6 0 1 1-4-4.55v2.4a2.25 2.25 0 1 0 1.65 2.15V5.2h2.45v1z"
      fill="#25f4ee"
      transform="translate(-0.55 -0.45)"
    />
    <path
      d="M15.6 6.2c.7.9 1.7 1.5 2.9 1.6v2.3c-1.1 0-2.1-.3-3-.9v4.5a4.6 4.6 0 1 1-4-4.55v2.4a2.25 2.25 0 1 0 1.65 2.15V5.2h2.45v1z"
      fill="#fe2c55"
      transform="translate(0.55 0.45)"
    />
    <path
      d="M15.6 6.2c.7.9 1.7 1.5 2.9 1.6v2.3c-1.1 0-2.1-.3-3-.9v4.5a4.6 4.6 0 1 1-4-4.55v2.4a2.25 2.25 0 1 0 1.65 2.15V5.2h2.45v1z"
      fill="#ffffff"
    />
  </svg>
);

export const GD = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-label="Google Drive" className="shrink-0">
    <path d="M8.2 3.5h7.6l6.7 11.6-3.8 6.4H5.3l-3.8-6.4L8.2 3.5z" fill="none" />
    <path d="M8.5 3.5h7l6.5 11.2h-7L8.5 3.5z" fill="#ffba00" />
    <path d="M8.5 3.5 2 14.7l3.5 6 6.5-11.2-3.5-6z" fill="#00ac47" />
    <path d="M5.5 20.7h13l3.5-6h-13l-3.5 6z" fill="#2684fc" />
  </svg>
);

export const Play = ({ size = 14 }) => (
  <PlayIcon size={size} className="translate-x-[1px] fill-current" aria-hidden="true" />
);

export function VideoTile({ size = "md" }) {
  const dims = size === "sm" ? "h-10 w-16 rounded-md" : "h-12 w-20 rounded-lg sm:h-[52px] sm:w-[88px]";
  return (
    <div
      className={`grid flex-none place-items-center border border-line bg-[#181a20] text-mute transition-colors duration-150 group-hover:border-[#343742] group-hover:text-ink ${dims}`}
    >
      <Play size={size === "sm" ? 11 : 13} />
    </div>
  );
}

const STATUS_MAP = {
  scheduled: { dot: "bg-warn", text: "text-ink", label: "Scheduled" },
  posting: { dot: "bg-accent animate-pulse", text: "text-accent", label: "Publishing" },
  done: { dot: "bg-ok", text: "text-mute", label: "Published" },
  failed: { dot: "bg-bad", text: "text-bad", label: "Failed" },
  connected: { dot: "bg-ok", text: "text-ink", label: "Connected" },
  disconnected: { dot: "bg-subtle", text: "text-mute", label: "Not connected" },
  pending: { dot: "bg-warn", text: "text-warn", label: "Pending" },
  approved: { dot: "bg-ok", text: "text-ink", label: "Approved" },
  suspended: { dot: "bg-bad", text: "text-bad", label: "Suspended" },
};

export function Badge({ s }) {
  const c = STATUS_MAP[s] || STATUS_MAP.scheduled;
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 text-xs font-medium ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

export function Plats({ p = [], showLabels = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      {p.includes("youtube") && (
        <span className="inline-flex items-center gap-1.5 text-xs text-mute">
          <YT s={13} />
          {showLabels && <span>YouTube</span>}
        </span>
      )}
      {p.includes("facebook") && (
        <span className="inline-flex items-center gap-1.5 text-xs text-mute">
          <FB s={14} />
          {showLabels && <span>Facebook</span>}
        </span>
      )}
      {p.includes("instagram") && (
        <span className="inline-flex items-center gap-1.5 text-xs text-mute">
          <IG s={14} />
          {showLabels && <span>Instagram</span>}
        </span>
      )}
      {p.includes("tiktok") && (
        <span className="inline-flex items-center gap-1.5 text-xs text-mute">
          <TT s={14} />
          {showLabels && <span>TikTok</span>}
        </span>
      )}
    </span>
  );
}

export const PageHead = ({ eyebrow, title, sub, children }) => (
  <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1 className="mt-2 break-words text-[28px] font-medium leading-[1.12] tracking-[-0.028em] text-ink sm:text-[36px]">
        {title}
      </h1>
      {sub && <p className="mt-2 max-w-xl text-sm leading-relaxed text-mute">{sub}</p>}
    </div>
    {children && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{children}</div>}
  </div>
);

export function ToastViewport({ toasts, dismiss }) {
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-3 z-50 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 sm:right-5 sm:top-5"
    >
      {toasts.map((t) => {
        const Icon = t.type === "error" ? AlertCircle : t.type === "info" ? Info : CheckCircle2;
        const iconTone =
          t.type === "error" ? "text-bad" : t.type === "info" ? "text-mute" : "text-ok";
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className="pointer-events-auto flex animate-toastIn items-start gap-2.5 rounded-xl border border-line bg-[#16181d] px-3.5 py-3 text-ink shadow-xl"
          >
            <Icon size={16} className={`mt-0.5 shrink-0 ${iconTone}`} />
            <p className="flex-1 break-words text-sm leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-mute transition-colors hover:text-ink"
            >
              <X size={14} />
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
      className="fixed inset-0 z-50 flex animate-fadeIn items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={() => onClose(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-modalIn rounded-xl border border-line bg-panel p-6 shadow-2xl"
      >
        <h3 id="confirm-dialog-title" className="text-base font-medium text-ink">
          {dialog.title}
        </h3>
        {dialog.message && <p className="mt-2 text-sm leading-relaxed text-mute">{dialog.message}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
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
