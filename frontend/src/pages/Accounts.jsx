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

function ChannelCard({ icon, name, description, statusText, features, on, href, platform, label, accentGlow, onDisconnect, busy }) {
  return (
    <section className="card relative overflow-hidden">
      {on && (
        <div
          aria-hidden
          className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl ${accentGlow}`}
        />
      )}

      <div className="relative flex flex-col justify-between gap-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg shadow-inner">
              {icon}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">{name}</h2>
              <p className="text-xs text-mute">{statusText}</p>
            </div>
          </div>
          <Badge s={on ? "connected" : "disconnected"} />
        </div>

        <p className="text-sm leading-relaxed text-mute">{description}</p>

        <ul className="space-y-2 border-t border-line/60 pt-4 text-xs text-ink/85">
          {features.map((feat) => (
            <li key={feat} className="flex items-center gap-2">
              <CheckCircle2 size={14} className={on ? "text-ok" : "text-mute/60"} />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <div className="pt-1">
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
        eyebrow="Integrations"
        title="Connected accounts"
        sub="Authorize your destinations once. Reelclock uses official OAuth tokens to publish on schedule."
      />

      {connectedMsg && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-ok/30 bg-ok/12 px-4 py-3.5 text-sm font-semibold text-ok"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{connectedMsg} is now connected and ready for scheduled uploads.</span>
          </div>
          <button type="button" onClick={clearBanner} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-bad/30 bg-bad/12 px-4 py-3.5 text-sm font-semibold text-bad"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={clearBanner} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <ChannelCard
          icon={<YT s={22} />}
          name="YouTube"
          statusText={user.youtube ? "Channel authorized" : "Not linked yet"}
          description="Automatically upload scheduled public videos straight to your YouTube channel with title and description."
          features={[
            "Resumable chunked uploads up to 4 GB",
            "Automatic title & description sync",
            "Instant youtu.be link captured on publish",
          ]}
          on={user.youtube}
          href="/connect/google"
          platform="youtube"
          label="Connect YouTube"
          accentGlow="bg-[#ff2424]/20"
          onDisconnect={handleDisconnect}
          busy={busyPlatform === "youtube"}
        />

        <ChannelCard
          icon={<FB s={26} />}
          name="Facebook Page"
          statusText={user.facebook ? user.fb_page_name || "Page authorized" : "Not linked yet"}
          description="Publish scheduled videos directly to a Facebook Page you administer using a long-lived Page access token."
          features={[
            "Long-lived Page token via Facebook Login",
            "Publishes native videos with caption & title",
            "Direct facebook.com post link after release",
          ]}
          on={user.facebook}
          href="/connect/facebook"
          platform="facebook"
          label="Connect Facebook Page"
          accentGlow="bg-[#1877f2]/25"
          onDisconnect={handleDisconnect}
          busy={busyPlatform === "facebook"}
        />
      </div>

      {/* Requirements Info Card */}
      <section className="card-subtle mt-6 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-elev text-accent">
          <ShieldCheck size={18} />
        </div>
        <div className="space-y-1.5 text-xs leading-relaxed text-mute">
          <div className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
            <Info size={14} className="text-accent" />
            Account requirements
          </div>
          <p>
            You need an active <strong className="text-ink/90">YouTube channel</strong> to publish to YouTube, and{" "}
            <strong className="text-ink/90">Admin access to a Facebook Page</strong> to publish to Facebook.
            Personal Facebook profiles are not supported by the Meta Graph API.
          </p>
        </div>
      </section>
    </>
  );
}
