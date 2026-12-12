import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { api } from "../api.js";
import { useApp } from "../ctx.js";
import { Logo } from "../ui.jsx";

const LAST_UPDATED = "December 12, 2026";

const LEGAL_TABS = [
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/terms", label: "Terms of Service" },
  { to: "/data-deletion", label: "Data Deletion" },
];

function useSupportEmail() {
  const [email, setEmail] = useState(null);
  useEffect(() => {
    let alive = true;
    api
      .publicInfo()
      .then((d) => {
        if (alive && d?.support_email) setEmail(d.support_email);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return email;
}

function ExtLink({ href, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink"
    >
      <span>{children}</span>
      <ExternalLink size={11} className="shrink-0 opacity-70" />
    </a>
  );
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-7 first:border-0 first:pt-0">
      <h2 className="text-base font-medium tracking-[-0.015em] text-ink sm:text-[17px]">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-mute">{children}</div>
    </section>
  );
}

function LegalShell({ pageTitle, eyebrow, title, subtitle, children }) {
  const { user } = useApp();
  const host = typeof window !== "undefined" ? window.location.host : "postiva";

  useEffect(() => {
    document.title = `${pageTitle} — Postiva`;
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      document.title = "Postiva";
    };
  }, [pageTitle]);

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[920px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-ink"
          >
            <Logo s={22} />
            <span>Postiva</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link to={user ? "/" : "/login"} className="btn-secondary btn-sm">
              <ArrowLeft size={13} />
              <span>{user ? "Back to app" : "Sign in"}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[920px] flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <div className="animate-pageEnter">
          <nav aria-label="Legal documents" className="mb-7 flex flex-wrap items-center gap-2">
            {LEGAL_TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  `rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    isActive
                      ? "border-ink/40 bg-elev text-ink"
                      : "border-line bg-panel text-mute hover:border-subtle hover:text-ink"
                  }`
                }
              >
                {t.label}
              </NavLink>
            ))}
          </nav>

          <div className="mb-8">
            <div className="eyebrow">{eyebrow}</div>
            <h1 className="mt-2.5 text-[30px] font-medium leading-[1.12] tracking-[-0.028em] text-ink sm:text-[38px]">
              {title}
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-mute">{subtitle}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-subtle">
              <span>Last updated: {LAST_UPDATED}</span>
              <span>·</span>
              <span>Service: Postiva ({host})</span>
            </div>
          </div>

          <article className="panel space-y-7 p-6 sm:p-8">{children}</article>
        </div>
      </main>

      <footer className="border-t border-line/70">
        <div className="mx-auto flex max-w-[920px] flex-col justify-between gap-3 px-4 py-6 text-xs text-subtle sm:flex-row sm:items-center sm:px-6">
          <span>Postiva · Automated video scheduling</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="transition-colors hover:text-ink">
              Privacy Policy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-ink">
              Terms of Service
            </Link>
            <Link to="/data-deletion" className="transition-colors hover:text-ink">
              Data Deletion
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ContactBlock({ supportEmail }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <p>
      If you have questions about this policy, your connected accounts, or a data request, please contact the
      Postiva administrator
      {supportEmail ? (
        <>
          {" "}
          at{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="font-mono text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
          >
            {supportEmail}
          </a>
        </>
      ) : origin ? (
        <> via {origin}</>
      ) : null}
      .
    </p>
  );
}

export function PrivacyPolicy() {
  const supportEmail = useSupportEmail();

  return (
    <LegalShell
      pageTitle="Privacy Policy"
      eyebrow="Legal"
      title="Privacy Policy"
      subtitle="How Postiva collects, uses, stores, and deletes your account data, videos, and connected social media credentials."
    >
      <Section id="overview" title="1. Overview">
        <p>
          Postiva (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the Service&rdquo;) is a video scheduling
          application that allows authorized users to upload videos or import videos from Google Drive and
          publish them on a chosen schedule to their connected YouTube channels, Facebook Pages, Instagram
          Business or Creator accounts, and TikTok accounts.
        </p>
        <p>
          We collect only the minimum information required to operate the scheduling service and publish
          content that you explicitly schedule. We never sell, rent, or trade your personal data or social
          media data to third parties, and we never use your data for advertising, profiling, or training
          artificial intelligence or machine learning models.
        </p>
      </Section>

      <Section id="data-collected" title="2. Information We Collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-medium text-ink">Postiva Account Information:</strong> Your chosen
            username, a salted cryptographic hash of your password, account approval status, and timestamps of
            account creation and recent sign-in.
          </li>
          <li>
            <strong className="font-medium text-ink">Scheduled Video Content &amp; Metadata:</strong> Video
            files you upload or import from Google Drive, along with the title, description/caption, target
            destinations, delivery settings (such as TikTok privacy level or Instagram grid sharing), scheduled
            publish time, and resulting published links or error messages.
          </li>
          <li>
            <strong className="font-medium text-ink">Connected Platform Tokens &amp; Profile Metadata:</strong>{" "}
            OAuth 2.0 access and refresh tokens granted when you connect third-party platforms, together with
            basic channel, Page, or profile display information (such as account ID, display name, username or
            handle, profile avatar URL, and public follower/video counts) so you can identify and select
            destinations in the interface.
          </li>
          <li>
            <strong className="font-medium text-ink">Essential Session Cookies:</strong> Strictly necessary
            HTTP session cookies used solely to keep you signed in and protect OAuth authorization flows
            against cross-site request forgery (CSRF). We do not use third-party advertising or tracking
            cookies.
          </li>
        </ul>
      </Section>

      <Section id="google" title="3. Google API Services (YouTube &amp; Google Drive) — Limited Use Disclosure">
        <p>
          When you connect Google, Postiva requests access to the following Google API scopes:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <span className="font-mono text-xs text-ink">youtube.upload</span> — to upload and publish the
            videos you schedule to the YouTube channel(s) you select.
          </li>
          <li>
            <span className="font-mono text-xs text-ink">youtube.readonly</span> — to display your connected
            YouTube channel name, handle, avatar, and basic channel statistics inside Postiva.
          </li>
          <li>
            <span className="font-mono text-xs text-ink">drive.readonly</span> — to list video files in your
            Google Drive when you open the Drive picker and download only the specific video file you choose
            to schedule. Postiva never modifies, shares, or deletes files in your Google Drive.
          </li>
        </ul>
        <p className="rounded-lg border border-line bg-bg/70 p-3.5 text-ink/90">
          Postiva&apos;s use and transfer to any other app of information received from Google APIs will
          adhere to the{" "}
          <ExtLink href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </ExtLink>
          , including the Limited Use requirements.
        </p>
        <p>
          You can disconnect Google at any time from the Postiva Accounts page or revoke Postiva&apos;s
          access directly in your{" "}
          <ExtLink href="https://myaccount.google.com/permissions">Google Account permissions</ExtLink>.
        </p>
      </Section>

      <Section id="meta" title="4. Meta Platforms (Facebook Pages &amp; Instagram Reels)">
        <p>
          When you connect Facebook or Instagram, Postiva uses Meta&apos;s official Facebook Graph API and
          Instagram Graph API with only the permissions needed for your chosen action:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong className="font-medium text-ink">Facebook Pages:</strong>{" "}
            <span className="font-mono text-xs text-ink">
              pages_show_list, pages_read_engagement, pages_manage_posts, publish_video
            </span>{" "}
            — used to list the Facebook Pages you administer and publish videos you schedule to the Pages you
            select.
          </li>
          <li>
            <strong className="font-medium text-ink">Instagram Reels:</strong>{" "}
            <span className="font-mono text-xs text-ink">
              instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement
            </span>{" "}
            — used to discover Instagram Business or Creator accounts linked to your Facebook Pages and
            publish scheduled Reels to the Instagram accounts you select.
          </li>
        </ul>
        <p>
          You can disconnect Facebook or Instagram at any time in Postiva&apos;s Accounts page, revoke
          access in{" "}
          <ExtLink href="https://www.facebook.com/settings?tab=business_tools">
            Facebook Business Integrations
          </ExtLink>
          , or follow our{" "}
          <Link to="/data-deletion" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
            Data Deletion Instructions
          </Link>
          .
        </p>
      </Section>

      <Section id="tiktok" title="5. TikTok API Services">
        <p>
          When you connect TikTok, Postiva uses TikTok Login Kit and the Content Posting API (
          <span className="font-mono text-xs text-ink">user.info.basic, video.publish, video.upload</span>,
          and optionally{" "}
          <span className="font-mono text-xs text-ink">user.info.profile, user.info.stats</span>) solely to
          identify your TikTok account and publish your scheduled videos directly or deliver them to your
          TikTok Drafts (Inbox) according to the privacy option you choose.
        </p>
        <p>
          You can disconnect TikTok at any time in Postiva&apos;s Accounts page or revoke authorization
          inside the TikTok app under <em>Settings and privacy &rarr; Security &rarr; Manage app permissions</em>.
        </p>
      </Section>

      <Section id="retention" title="6. Storage, Retention &amp; Deletion">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-medium text-ink">Temporary Video Files:</strong> Locally uploaded video
            files are stored temporarily on the Postiva server strictly until your scheduled publish completes,
            then automatically deleted from server disk. Videos selected from Google Drive are not stored on
            server disk while scheduled—they are fetched temporarily only at publish time and deleted
            immediately once publishing finishes. Deleting a scheduled video also removes any stored file
            immediately.
          </li>
          <li>
            <strong className="font-medium text-ink">OAuth Tokens:</strong> Access and refresh tokens are
            stored server-side in our database and are never exposed to the browser UI. Disconnecting a
            platform immediately deletes all stored tokens and cached profile metadata for that platform.
          </li>
          <li>
            <strong className="font-medium text-ink">Full Data Deletion:</strong> See our{" "}
            <Link to="/data-deletion" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
              Data Deletion Instructions
            </Link>{" "}
            to remove all connected platform tokens, scheduled posts, or your entire Postiva account.
          </li>
        </ul>
      </Section>

      <Section id="security" title="7. Data Security">
        <p>
          All traffic to and from Postiva is protected over HTTPS/TLS in production. Passwords are stored
          using strong salted hashes, OAuth flows use state parameters (and PKCE where supported), and OAuth
          tokens remain strictly on the server. While no online system can guarantee absolute security, we
          maintain strict access controls and limit access to authorized accounts only.
        </p>
      </Section>

      <Section id="changes-contact" title="8. Changes &amp; Contact">
        <p>
          We may update this Privacy Policy from time to time to reflect service improvements or platform
          policy changes. The &ldquo;Last updated&rdquo; date at the top of this page indicates the most
          recent revision.
        </p>
        <ContactBlock supportEmail={supportEmail} />
      </Section>
    </LegalShell>
  );
}

export function TermsOfService() {
  const supportEmail = useSupportEmail();

  return (
    <LegalShell
      pageTitle="Terms of Service"
      eyebrow="Legal"
      title="Terms of Service"
      subtitle="The terms and conditions governing your use of Postiva and its third-party publishing integrations."
    >
      <Section id="acceptance" title="1. Acceptance of Terms">
        <p>
          By accessing or using Postiva (&ldquo;the Service&rdquo;), you agree to be bound by these Terms
          of Service and our{" "}
          <Link to="/privacy" className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
            Privacy Policy
          </Link>
          . If you do not agree to these terms, do not use the Service.
        </p>
      </Section>

      <Section id="service" title="2. Description of the Service">
        <p>
          Postiva provides tools for authorized users to upload video files or import videos from Google
          Drive, organize a publishing calendar, and automatically publish those videos on a schedule to
          connected YouTube channels, Facebook Pages, Instagram Business or Creator accounts, and TikTok
          accounts.
        </p>
      </Section>

      <Section id="accounts" title="3. Accounts &amp; Eligibility">
        <p>
          New Postiva accounts may require administrator approval before publishing features are enabled.
          You are responsible for maintaining the confidentiality of your login credentials and for all
          activity that occurs under your account. You must be legally permitted to enter into these Terms
          and to manage the social media accounts you connect.
        </p>
      </Section>

      <Section id="content" title="4. User Content &amp; Ownership">
        <p>
          You retain full ownership and intellectual property rights to all videos, titles, descriptions,
          and other content you upload or schedule through Postiva.
        </p>
        <p>
          By scheduling a video, you grant Postiva a limited, revocable, non-exclusive license to store
          your video temporarily and transmit it via official APIs solely to the third-party platforms and
          destinations you explicitly select.
        </p>
        <p>
          You represent and warrant that you own or have all necessary rights, licenses, and permissions to
          publish your content, and that your content does not infringe any copyright, trademark, privacy, or
          other third-party rights or violate any applicable law.
        </p>
      </Section>

      <Section id="third-party" title="5. Third-Party Platform Terms">
        <p>
          Postiva integrates with external services via their official APIs. By connecting your accounts
          and publishing content through Postiva, you also agree to comply with the applicable terms and
          policies of each connected platform:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <ExtLink href="https://www.youtube.com/t/terms">YouTube Terms of Service</ExtLink> and{" "}
            <ExtLink href="https://policies.google.com/privacy">Google Privacy Policy</ExtLink>
          </li>
          <li>
            <ExtLink href="https://www.facebook.com/terms.php">Meta / Facebook Terms of Service</ExtLink> and{" "}
            <ExtLink href="https://help.instagram.com/581066165581870">Instagram Terms of Use</ExtLink>
          </li>
          <li>
            <ExtLink href="https://www.tiktok.com/legal/terms-of-service">TikTok Terms of Service</ExtLink>{" "}
            and{" "}
            <ExtLink href="https://www.tiktok.com/community-guidelines">TikTok Community Guidelines</ExtLink>
          </li>
        </ul>
        <p>
          Postiva is not affiliated with, endorsed by, or sponsored by Google LLC, YouTube, Meta Platforms,
          Inc., Instagram, or TikTok. Publishing reliability is subject to each platform&apos;s API
          availability, upload limits, rate limits, and review rules.
        </p>
      </Section>

      <Section id="acceptable-use" title="6. Acceptable Use">
        <p>You agree not to use Postiva to:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Publish spam, illegal, deceptive, hateful, abusive, or copyright-infringing media.</li>
          <li>Circumvent platform quotas, rate limits, privacy settings, or API restrictions.</li>
          <li>Attempt to gain unauthorized access to other users&apos; accounts, tokens, or server infrastructure.</li>
          <li>Upload malicious files or interfere with the stability of the Service.</li>
        </ul>
      </Section>

      <Section id="termination" title="7. Suspension &amp; Termination">
        <p>
          You may stop using Postiva and disconnect your social media accounts at any time. We reserve the
          right to suspend or terminate accounts that violate these Terms, abuse third-party APIs, or pose a
          security risk.
        </p>
      </Section>

      <Section id="disclaimers" title="8. Disclaimers &amp; Limitation of Liability">
        <p>
          The Service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without
          warranties of any kind, whether express or implied. We do not guarantee uninterrupted availability
          or that every scheduled publish will succeed if a third-party API experiences downtime, rejects a
          video format, or revokes a token. To the maximum extent permitted by law, Postiva shall not be
          liable for any indirect, incidental, special, or consequential damages arising from your use of
          the Service.
        </p>
      </Section>

      <Section id="contact" title="9. Changes &amp; Contact">
        <p>
          We may update these Terms of Service periodically. Continued use of the Service after updates take
          effect constitutes acceptance of the revised Terms.
        </p>
        <ContactBlock supportEmail={supportEmail} />
      </Section>
    </LegalShell>
  );
}

export function DataDeletion() {
  const supportEmail = useSupportEmail();

  return (
    <LegalShell
      pageTitle="Data Deletion Instructions"
      eyebrow="Legal"
      title="Data Deletion Instructions"
      subtitle="How to disconnect your social media accounts, remove stored OAuth tokens, and request complete deletion of your Postiva data."
    >
      <Section id="disconnect-self" title="1. Disconnect Platforms Immediately Inside Postiva">
        <p>
          You can immediately delete your stored OAuth access tokens and cached channel, Page, or profile
          metadata for any platform at any time:
        </p>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Sign in to your Postiva account.</li>
          <li>
            Open the <strong className="font-medium text-ink">Accounts</strong> page (
            <span className="font-mono text-xs text-ink">/accounts</span>).
          </li>
          <li>
            Click <strong className="font-medium text-ink">Disconnect</strong> next to YouTube, Facebook
            Pages, Instagram, or TikTok (or remove an individual YouTube channel).
          </li>
        </ol>
        <p>
          Disconnecting immediately clears all stored OAuth tokens and cached metadata for that platform from
          our database.
        </p>
      </Section>

      <Section id="delete-videos" title="2. Delete Scheduled Videos &amp; Files">
        <p>
          To delete any scheduled or failed video and its stored media file, open the{" "}
          <strong className="font-medium text-ink">Schedule</strong> dashboard or{" "}
          <strong className="font-medium text-ink">Calendar</strong> and click the delete (trash) button on
          the video. Published video files are also automatically deleted from server disk as soon as
          publishing finishes.
        </p>
      </Section>

      <Section id="revoke-platform" title="3. Revoke Access Directly on Third-Party Platforms">
        <p>
          You may also revoke Postiva&apos;s authorization directly from each third-party platform&apos;s
          security settings:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong className="font-medium text-ink">Facebook &amp; Instagram (Meta):</strong> Visit{" "}
            <ExtLink href="https://www.facebook.com/settings?tab=business_tools">
              Facebook Business Integrations
            </ExtLink>
            , locate <strong className="font-medium text-ink">Postiva</strong>, and click{" "}
            <em>Remove</em>.
          </li>
          <li>
            <strong className="font-medium text-ink">Google (YouTube &amp; Google Drive):</strong> Visit{" "}
            <ExtLink href="https://myaccount.google.com/permissions">Google Account Permissions</ExtLink>,
            select <strong className="font-medium text-ink">Postiva</strong>, and choose{" "}
            <em>Delete all connections</em>.
          </li>
          <li>
            <strong className="font-medium text-ink">TikTok:</strong> Open the TikTok app, go to{" "}
            <em>Profile &rarr; Menu &rarr; Settings and privacy &rarr; Security &rarr; Manage app permissions</em>
            , select <strong className="font-medium text-ink">Postiva</strong>, and tap <em>Remove access</em>.
          </li>
        </ul>
      </Section>

      <Section id="full-account" title="4. Request Full Postiva Account &amp; Data Deletion">
        <p>
          To permanently delete your entire Postiva user account along with all associated post history,
          scheduled files, and connected tokens, please contact the administrator with your Postiva
          username (and, if applicable, the connected Facebook Page, Instagram handle, YouTube channel, or
          TikTok handle).
        </p>
        <ContactBlock supportEmail={supportEmail} />
        <p>
          Verified deletion requests are completed promptly (typically within 7 days), permanently erasing
          your user record, all OAuth tokens, and all remaining media files from our database and storage.
        </p>
      </Section>
    </LegalShell>
  );
}
