import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowUpRight, Check, CheckCircle2, HardDrive, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Badge, FB, fmt, PageHead, TT, YT } from "../ui.jsx";

function fmtNum(n) {
  if (n === null || n === undefined) return "—";
  return Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function fmtExact(n) {
  if (n === null || n === undefined) return "";
  return Intl.NumberFormat().format(n);
}

export default function Accounts() {
  const { user, setUser, posts, toast, confirm } = useApp();
  const [params, setParams] = useSearchParams();
  const [busyPlatform, setBusyPlatform] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const autoRefreshed = useRef(false);

  const connectedMsg = params.get("connected");
  const errorMsg = params.get("error");

  useEffect(() => {
    if (connectedMsg) toast(`${connectedMsg} connected.`);
    else if (errorMsg) toast(errorMsg, "error");
  }, [connectedMsg, errorMsg, toast]);

  // Auto-fetch channel details once if connected but not yet cached
  useEffect(() => {
    if (autoRefreshed.current) return;
    const needsYt = user.youtube && user.yt_read && !user.yt_channel;
    const needsFb = user.facebook && !user.fb_page;
    const needsTt = user.tiktok && !user.tiktok_profile;
    if (needsYt || needsFb || needsTt) {
      autoRefreshed.current = true;
      api.refreshAccounts().then(setUser).catch(() => {});
    }
  }, [user, setUser]);

  const clearBanner = () => setParams({}, { replace: true });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const updated = await api.refreshAccounts();
      setUser(updated);
      toast("Channel information refreshed.");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setRefreshing(false);
    }
  };

  const [busyAction, setBusyAction] = useState(null);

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

  const handleSelectYoutube = async (ch) => {
    setBusyAction(`yt:sel:${ch.id}`);
    try {
      setUser(await api.selectYoutubeChannel(ch.id));
      toast(`Default YouTube channel set to "${ch.title}".`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveYoutube = async (ch) => {
    const ok = await confirm({
      title: `Remove "${ch.title}"?`,
      message: "Videos scheduled specifically for this channel won't publish unless you reconnect it.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    setBusyAction(`yt:rm:${ch.id}`);
    try {
      setUser(await api.removeYoutubeChannel(ch.id));
      toast(`Removed "${ch.title}".`, "info");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectFacebook = async (pg) => {
    setBusyAction(`fb:sel:${pg.id}`);
    try {
      setUser(await api.selectFacebookPage(pg.id));
      toast(`Default Facebook Page set to "${pg.name}".`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyAction(null);
    }
  };

  const yt = user.yt_channel;
  const ytChannels = user.yt_channels?.length ? user.yt_channels : yt ? [yt] : [];
  const defaultYtId = user.yt_default_channel_id || ytChannels[0]?.id;
  const fb = user.fb_page;
  const fbPages = user.fb_pages?.length ? user.fb_pages : fb ? [fb] : [];
  const defaultFbId = user.fb_page_id || fbPages[0]?.id;
  const tt = user.tiktok_profile;
  const connectedCount = (user.youtube ? 1 : 0) + (user.facebook ? 1 : 0) + (user.tiktok ? 1 : 0);
  const scheduledCount = posts.filter((p) => p.status === "scheduled" || p.status === "posting").length;
  const publishedCount = posts.filter((p) => p.status === "done").length;

  return (
    <div className="max-w-4xl">
      <PageHead
        eyebrow="Accounts"
        title="Accounts & channels"
        sub="Manage your Reelclock account, connected publishing channels, and Google Drive access."
      >
        {(user.youtube || user.facebook || user.tiktok) && (
          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="btn-secondary btn-sm"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh info"}
          </button>
        )}
      </PageHead>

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

      {/* Reelclock Account Summary Strip */}
      <section className="panel mb-6 grid grid-cols-2 divide-y divide-line overflow-hidden sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="min-w-0 p-4 sm:p-5">
          <div className="text-xs text-mute">Account</div>
          <div className="mt-1.5 truncate text-sm font-medium text-ink">{user.username}</div>
          {user.created_at && (
            <div className="mt-0.5 truncate font-mono text-[11px] text-subtle">
              Joined {fmt(user.created_at, { month: "short", year: "numeric" })}
            </div>
          )}
        </div>

        <div className="min-w-0 border-l border-line p-4 sm:border-l-0 sm:p-5">
          <div className="text-xs text-mute">Connected</div>
          <div className="mt-1.5 font-mono text-xl font-medium text-ink">{connectedCount}/3</div>
          <div className="mt-0.5 text-[11px] text-subtle">
            {user.drive ? "Drive enabled" : "Drive not linked"}
          </div>
        </div>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="text-xs text-mute">Scheduled</div>
          <div className="mt-1.5 font-mono text-xl font-medium text-ink">{scheduledCount}</div>
          <div className="mt-0.5 text-[11px] text-subtle">In queue</div>
        </div>

        <div className="min-w-0 border-l border-line p-4 sm:border-l-0 sm:p-5">
          <div className="text-xs text-mute">Published</div>
          <div className="mt-1.5 font-mono text-xl font-medium text-ink">{publishedCount}</div>
          <div className="mt-0.5 text-[11px] text-subtle">All time</div>
        </div>
      </section>

      {/* Channel Panels */}
      <div className="space-y-5">
        {/* YouTube & Google Drive */}
        <section className="panel overflow-hidden">
          <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              {user.youtube && yt?.avatar ? (
                <img
                  src={yt.avatar}
                  alt={yt.title}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-full border border-line object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-bg">
                  <YT s={18} />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate text-base font-medium text-ink">
                    {user.youtube && yt?.title ? yt.title : "YouTube"}
                  </h2>
                  <Badge s={user.youtube ? "connected" : "disconnected"} />
                  {ytChannels.length > 1 && (
                    <span className="rounded-full border border-line bg-bg px-2 py-0.5 font-mono text-[11px] text-mute">
                      {ytChannels.length} channels
                    </span>
                  )}
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-mute">
                  {user.youtube ? (
                    <>
                      {yt?.handle && <span className="font-mono">{yt.handle}</span>}
                      {yt?.url && (
                        <a
                          href={yt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:opacity-80"
                        >
                          Open channel <ArrowUpRight size={11} />
                        </a>
                      )}
                      {!yt && <span>Channel authorized for uploads</span>}
                    </>
                  ) : (
                    <span>Connect Google to publish to YouTube and import videos from Google Drive.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {user.youtube ? (
                <>
                  {(!user.drive || !user.yt_read) ? (
                    <a href="/connect/google" className="btn btn-sm">
                      Reconnect for Drive &amp; stats
                    </a>
                  ) : (
                    <a href="/connect/google" className="btn-secondary btn-sm">
                      <Plus size={13} />
                      Add channel
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={busyPlatform === "youtube"}
                    onClick={() => handleDisconnect("youtube", ytChannels.length > 1 ? "all YouTube channels" : "YouTube")}
                    className="btn-ghost btn-sm hover:border-bad/40 hover:text-bad"
                  >
                    {busyPlatform === "youtube" && <Loader2 size={13} className="animate-spin" />}
                    {ytChannels.length > 1 ? "Disconnect all" : "Disconnect"}
                  </button>
                </>
              ) : (
                <a href="/connect/google" className="btn btn-sm w-full sm:w-auto">
                  Connect YouTube &amp; Drive
                </a>
              )}
            </div>
          </div>

          {user.youtube && (
            <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-bg/40 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-3.5">
                <div className="text-[11px] text-mute">Subscribers</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(yt?.subscribers)}>
                  {fmtNum(yt?.subscribers)}
                </div>
              </div>
              <div className="border-l border-line px-5 py-3.5 sm:border-l-0">
                <div className="text-[11px] text-mute">Videos</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(yt?.videos)}>
                  {fmtNum(yt?.videos)}
                </div>
              </div>
              <div className="px-5 py-3.5">
                <div className="text-[11px] text-mute">Total views</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(yt?.views)}>
                  {fmtNum(yt?.views)}
                </div>
              </div>
              <div className="border-l border-line px-5 py-3.5 sm:border-l-0">
                <div className="text-[11px] text-mute">Google Drive</div>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink">
                  <HardDrive size={12} className={user.drive ? "text-ok" : "text-subtle"} />
                  <span>{user.drive ? "Enabled" : "Reconnect needed"}</span>
                </div>
              </div>
            </div>
          )}

          {user.youtube && ytChannels.length > 1 && (
            <div className="border-t border-line">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-bg/25 px-5 py-2.5 sm:px-6">
                <span className="text-[11px] font-medium uppercase tracking-wider text-subtle">
                  Connected channels
                </span>
                <span className="text-[11px] text-subtle">
                  Default is pre-selected; you can pick any channel per video.
                </span>
              </div>
              <div className="divide-y divide-line">
                {ytChannels.map((ch) => {
                  const isDefault = ch.id === defaultYtId;
                  const selecting = busyAction === `yt:sel:${ch.id}`;
                  const removing = busyAction === `yt:rm:${ch.id}`;
                  return (
                    <div
                      key={ch.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {ch.avatar ? (
                          <img
                            src={ch.avatar}
                            alt={ch.title}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 shrink-0 rounded-full border border-line object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-bg">
                            <YT s={13} />
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-ink">{ch.title}</span>
                            {isDefault && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ok/30 bg-ok/10 px-2 py-0.5 text-[10px] font-medium text-ok">
                                <Check size={10} /> Default
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-mute">
                            {[
                              ch.handle,
                              ch.subscribers != null ? `${fmtNum(ch.subscribers)} subs` : null,
                              ch.drive ? "Drive" : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "Authorized channel"}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!isDefault && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => handleSelectYoutube(ch)}
                            className="btn-secondary btn-sm"
                          >
                            {selecting && <Loader2 size={12} className="animate-spin" />}
                            Set default
                          </button>
                        )}
                        {ch.url && (
                          <a
                            href={ch.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${ch.title}`}
                            title="Open channel"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elev hover:text-ink"
                          >
                            <ArrowUpRight size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => handleRemoveYoutube(ch)}
                          aria-label={`Remove ${ch.title}`}
                          title="Remove channel"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elev hover:text-bad disabled:opacity-50"
                        >
                          {removing ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Facebook Page */}
        <section className="panel overflow-hidden">
          <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              {user.facebook && fb?.avatar ? (
                <img
                  src={fb.avatar}
                  alt={fb.name}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-full border border-line object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-bg">
                  <FB s={20} />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="truncate text-base font-medium text-ink">
                    {user.facebook ? fb?.name || user.fb_page_name || "Facebook Page" : "Facebook Page"}
                  </h2>
                  <Badge s={user.facebook ? "connected" : "disconnected"} />
                  {fbPages.length > 1 && (
                    <span className="rounded-full border border-line bg-bg px-2 py-0.5 font-mono text-[11px] text-mute">
                      {fbPages.length} Pages
                    </span>
                  )}
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-mute">
                  {user.facebook ? (
                    <>
                      {fb?.category && <span>{fb.category}</span>}
                      {fb?.link && (
                        <a
                          href={fb.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:opacity-80"
                        >
                          Open Page <ArrowUpRight size={11} />
                        </a>
                      )}
                      {!fb && <span>Page authorized for uploads</span>}
                    </>
                  ) : (
                    <span>Publish scheduled videos to any Facebook Page you administer.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {user.facebook ? (
                <>
                  <a href="/connect/facebook" className="btn-secondary btn-sm">
                    Manage Pages
                  </a>
                  <button
                    type="button"
                    disabled={busyPlatform === "facebook"}
                    onClick={() => handleDisconnect("facebook", fbPages.length > 1 ? "all Facebook Pages" : "Facebook Page")}
                    className="btn-ghost btn-sm hover:border-bad/40 hover:text-bad"
                  >
                    {busyPlatform === "facebook" && <Loader2 size={13} className="animate-spin" />}
                    Disconnect
                  </button>
                </>
              ) : (
                <a href="/connect/facebook" className="btn btn-sm w-full sm:w-auto">
                  Connect Facebook
                </a>
              )}
            </div>
          </div>

          {user.facebook && (
            <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-bg/40 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-3.5">
                <div className="text-[11px] text-mute">Followers</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(fb?.followers)}>
                  {fmtNum(fb?.followers)}
                </div>
              </div>
              <div className="border-l border-line px-5 py-3.5 sm:border-l-0">
                <div className="text-[11px] text-mute">Page likes</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(fb?.likes)}>
                  {fmtNum(fb?.likes)}
                </div>
              </div>
              <div className="col-span-2 px-5 py-3.5 sm:col-span-1">
                <div className="text-[11px] text-mute">Page ID</div>
                <div className="mt-1 truncate font-mono text-xs text-ink/85">{fb?.id || "—"}</div>
              </div>
            </div>
          )}

          {user.facebook && fbPages.length > 1 && (
            <div className="border-t border-line">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-bg/25 px-5 py-2.5 sm:px-6">
                <span className="text-[11px] font-medium uppercase tracking-wider text-subtle">
                  Connected Pages
                </span>
                <span className="text-[11px] text-subtle">
                  Default is pre-selected; you can pick any Page per video.
                </span>
              </div>
              <div className="divide-y divide-line">
                {fbPages.map((pg) => {
                  const isDefault = pg.id === defaultFbId;
                  const selecting = busyAction === `fb:sel:${pg.id}`;
                  return (
                    <div
                      key={pg.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {pg.avatar ? (
                          <img
                            src={pg.avatar}
                            alt={pg.name}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 shrink-0 rounded-full border border-line object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-bg">
                            <FB s={15} />
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-ink">{pg.name}</span>
                            {isDefault && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ok/30 bg-ok/10 px-2 py-0.5 text-[10px] font-medium text-ok">
                                <Check size={10} /> Default
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-mute">
                            {[
                              pg.category,
                              pg.followers != null ? `${fmtNum(pg.followers)} followers` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || `Page ID ${pg.id}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!isDefault && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => handleSelectFacebook(pg)}
                            className="btn-secondary btn-sm"
                          >
                            {selecting && <Loader2 size={12} className="animate-spin" />}
                            Set default
                          </button>
                        )}
                        {pg.link && (
                          <a
                            href={pg.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${pg.name}`}
                            title="Open Page"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-elev hover:text-ink"
                          >
                            <ArrowUpRight size={14} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* TikTok */}
        <section className="panel overflow-hidden">
          <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              {user.tiktok && tt?.avatar ? (
                <img
                  src={tt.avatar}
                  alt={tt.display_name || "TikTok"}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 shrink-0 rounded-full border border-line object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-bg">
                  <TT s={22} />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="truncate text-base font-medium text-ink">
                    {user.tiktok ? tt?.display_name || "TikTok" : "TikTok"}
                  </h2>
                  <Badge s={user.tiktok ? "connected" : "disconnected"} />
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-mute">
                  {user.tiktok ? (
                    <>
                      {tt?.username && <span className="font-mono">{tt.username}</span>}
                      {tt?.url && (
                        <a
                          href={tt.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:opacity-80"
                        >
                          Open profile <ArrowUpRight size={11} />
                        </a>
                      )}
                      {!tt && <span>Account authorized for uploads</span>}
                    </>
                  ) : (
                    <span>Publish scheduled videos directly to your TikTok account or TikTok Drafts.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {user.tiktok ? (
                <button
                  type="button"
                  disabled={busyPlatform === "tiktok"}
                  onClick={() => handleDisconnect("tiktok", "TikTok")}
                  className="btn-ghost btn-sm hover:border-bad/40 hover:text-bad"
                >
                  {busyPlatform === "tiktok" && <Loader2 size={13} className="animate-spin" />}
                  Disconnect
                </button>
              ) : (
                <a href="/connect/tiktok" className="btn btn-sm w-full sm:w-auto">
                  Connect TikTok
                </a>
              )}
            </div>
          </div>

          {user.tiktok && (
            <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-bg/40 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-3.5">
                <div className="text-[11px] text-mute">Followers</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(tt?.followers)}>
                  {fmtNum(tt?.followers)}
                </div>
              </div>
              <div className="border-l border-line px-5 py-3.5 sm:border-l-0">
                <div className="text-[11px] text-mute">Likes</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(tt?.likes)}>
                  {fmtNum(tt?.likes)}
                </div>
              </div>
              <div className="px-5 py-3.5">
                <div className="text-[11px] text-mute">Videos</div>
                <div className="mt-1 font-mono text-sm font-medium text-ink" title={fmtExact(tt?.videos)}>
                  {fmtNum(tt?.videos)}
                </div>
              </div>
              <div className="border-l border-line px-5 py-3.5 sm:border-l-0">
                <div className="text-[11px] text-mute">Handle</div>
                <div className="mt-1 truncate font-mono text-xs text-ink/85">{tt?.username || "—"}</div>
              </div>
            </div>
          )}
        </section>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-subtle">
        Requires a YouTube channel (YouTube Data API v3 &amp; Google Drive API), admin access to a Facebook
        Page, or a TikTok account connected via the TikTok Content Posting API.
      </p>
    </div>
  );
}
