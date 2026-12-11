import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, FB, PageHead, YT } from "../ui.jsx";

function AccountRow({ icon, name, sub, on, href, platform, label, onDisconnect, busy }) {
  return (
    <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-bg">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-medium text-ink">{name}</h2>
            <Badge s={on ? "connected" : "disconnected"} />
          </div>
          <p className="mt-0.5 truncate text-xs text-mute">{sub}</p>
        </div>
      </div>

      <div className="shrink-0">
        {on ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => onDisconnect(platform, name)}
            className="btn-ghost btn-sm w-full hover:border-bad/40 hover:text-bad sm:w-auto"
          >
            {busy && <Loader2 size={13} className="animate-spin" />}
            Disconnect
          </button>
        ) : (
          <a href={href} className="btn btn-sm w-full sm:w-auto">
            {label}
          </a>
        )}
      </div>
    </div>
  );
}

export default function Accounts() {
  const { user, setUser, toast, confirm } = useApp();
  const [params, setParams] = useSearchParams();
  const [busyPlatform, setBusyPlatform] = useState(null);

  const connectedMsg = params.get("connected");
  const errorMsg = params.get("error");

  useEffect(() => {
    if (connectedMsg) toast(`${connectedMsg} connected.`);
    else if (errorMsg) toast(errorMsg, "error");
  }, [connectedMsg, errorMsg, toast]);

  const clearBanner = () => setParams({}, { replace: true });

  const handleDisconnect = async (platform, displayName) => {
    const ok = await confirm({
      title: `Disconnect ${displayName}?`,
      message: `Scheduled videos won't publish to ${displayName} until you reconnect it.`,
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
    <div className="max-w-3xl">
      <PageHead
        eyebrow="Accounts"
        title="Connected accounts"
        sub="Connect your YouTube channel and Facebook Page once. Reelclock publishes automatically on your schedule."
      />

      {connectedMsg && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ok/30 bg-ok/10 px-4 py-3 text-sm text-ok"
        >
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{connectedMsg} connected.</span>
          </div>
          <button type="button" onClick={clearBanner} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bad/30 bg-bad/10 px-4 py-3 text-sm text-bad"
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span className="break-words">{errorMsg}</span>
          </div>
          <button type="button" onClick={clearBanner} className="text-xs underline opacity-80 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      <section className="panel divide-y divide-line overflow-hidden">
        <AccountRow
          icon={<YT s={18} />}
          name="YouTube"
          sub={user.youtube ? "Channel authorized for scheduled uploads" : "Upload scheduled public videos to your YouTube channel"}
          on={user.youtube}
          href="/connect/google"
          platform="youtube"
          label="Connect YouTube"
          onDisconnect={handleDisconnect}
          busy={busyPlatform === "youtube"}
        />

        <AccountRow
          icon={<FB s={20} />}
          name="Facebook Page"
          sub={
            user.facebook
              ? user.fb_page_name || "Page authorized for scheduled uploads"
              : "Publish scheduled videos to a Facebook Page you administer"
          }
          on={user.facebook}
          href="/connect/facebook"
          platform="facebook"
          label="Connect Facebook"
          onDisconnect={handleDisconnect}
          busy={busyPlatform === "facebook"}
        />
      </section>

      <p className="mt-4 text-xs leading-relaxed text-subtle">
        Requires a YouTube channel and admin access to a Facebook Page. Personal Facebook profiles are
        not supported.
      </p>
    </div>
  );
}
