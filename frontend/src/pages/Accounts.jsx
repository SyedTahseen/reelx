import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  ShieldCheck,
  Unlink,
} from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, FB, PageHead, YT } from "../ui.jsx";

function ChannelCard({
  icon,
  name,
  description,
  statusText,
  features,
  on,
  href,
  platform,
  label,
  onDisconnect,
  busy,
  delay = "0ms",
}) {
  return (
    <section
      style={{ "--d": delay }}
      className="card card-hover flex min-w-0 animate-revealUp flex-col justify-between gap-5"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-bg">
              {icon}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-semibold text-ink">{name}</h2>
              <p className="truncate text-xs text-mute">{statusText}</p>
            </div>
          </div>
          <Badge s={on ? "connected" : "disconnected"} />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-mute">{description}</p>

        <ul className="mt-4 space-y-2 border-t border-line/70 pt-4 text-xs text-ink/85">
          {features.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <CheckCircle2 size={14} className={`mt-0.5 shrink-0 ${on ? "text-ok" : "text-mute/60"}`} />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        {on ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onDisconnect(platform, name)}
            className="btn-ghost w-full hover:border-bad/35 hover:bg-bad/10 hover:text-bad"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Unlink size={15} />}
            Disconnect {name}
          </button>
        ) : (
          <a href={href} className="btn w-full">
            {label}
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </section>
  );
}

export default function Accounts() {
  const { user, setUser, toast, confirm } = useApp();
  const [params, setParams] = useSearchParams();
  const [busyPlatform, setBusyPlatform] = useState(null);

  const connectedMsg = params.get("connected");
  const errorMsg = params.get("error");

  useEffect(() => {
    if (connectedMsg) toast(`${connectedMsg} connected successfully.`);
    else if (errorMsg) toast(errorMsg, "error");
  }, [connectedMsg, errorMsg, toast]);

  const clearBanner = () => setParams({}, { replace: true });

  const handleDisconnect = async (platform, displayName) => {
    const ok = await confirm({
      title: `Disconnect ${displayName}?`,
      message: `Reelclock will no longer be able to publish scheduled videos to ${displayName} until you reconnect it.`,
      confirmLabel: "Disconnect",
      danger: true,
    });
    if (!ok) return;

    setBusyPlatform(platform);
    try {
      setUser(await api.disconnect(platform));
      toast(`${displayName} disconnected.`, "info");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyPlatform(null);
    }
  };

  return (
    <>
      <PageHead
        eyebrow="Accounts"
        title="Connected accounts"
        sub="Connect once. Reelclock publishes scheduled videos on your behalf using official OAuth."
      />

      {connectedMsg && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ok/30 bg-ok/12 px-4 py-3 text-sm font-medium text-ok"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <CheckCircle2 size={17} className="shrink-0" />
            <span className="break-words">{connectedMsg} connected and ready for scheduled uploads.</span>
          </div>
          <button type="button" onClick={clearBanner} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-bad/30 bg-bad/12 px-4 py-3 text-sm font-medium text-bad"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AlertCircle size={17} className="shrink-0" />
            <span className="break-words">{errorMsg}</span>
          </div>
          <button type="button" onClick={clearBanner} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <ChannelCard
          icon={<YT s={22} />}
          name="YouTube"
          statusText={user.youtube ? "Channel connected" : "Not connected"}
          description="Automatically upload scheduled public videos to your YouTube channel with title and description."
          features={[
            "Resumable chunked uploads up to 4 GB",
            "Automatic title & description sync",
            "Direct youtu.be link captured after publish",
          ]}
          on={user.youtube}
          href="/connect/google"
          platform="youtube"
          label="Connect YouTube"
          onDisconnect={handleDisconnect}
          busy={busyPlatform === "youtube"}
          delay="50ms"
        />

        <ChannelCard
          icon={<FB s={26} />}
          name="Facebook Page"
          statusText={user.facebook ? user.fb_page_name || "Page connected" : "Not connected"}
          description="Publish scheduled videos directly to a Facebook Page you manage using a long-lived Page token."
          features={[
            "Long-lived Page access via Facebook Login",
            "Native video uploads with title & caption",
            "Direct facebook.com link captured on release",
          ]}
          on={user.facebook}
          href="/connect/facebook"
          platform="facebook"
          label="Connect Facebook Page"
          onDisconnect={handleDisconnect}
          busy={busyPlatform === "facebook"}
          delay="120ms"
        />
      </div>

      <section
        style={{ "--d": "190ms" }}
        className="card-subtle mt-6 flex animate-revealUp flex-col gap-3.5 sm:flex-row sm:items-start"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-elev text-accent">
          <ShieldCheck size={18} />
        </div>
        <div className="min-w-0 space-y-1 text-xs leading-relaxed text-mute">
          <div className="flex items-center gap-1.5 font-display text-sm font-semibold text-ink">
            <Info size={14} className="text-accent" />
            Account requirements
          </div>
          <p>
            You need an active <strong className="text-ink/90">YouTube channel</strong> to publish to
            YouTube, and <strong className="text-ink/90">Admin access to a Facebook Page</strong> to
            publish to Facebook. Personal Facebook profiles are not supported.
          </p>
        </div>
      </section>
    </>
  );
}
