import { Link } from 'react-router-dom'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { Seo } from '../components/Seo'
import { seoPages } from '../seo-data'

type PolicyKind = 'privacy' | 'terms'

interface TextPageProps {
  kind: PolicyKind
}

export function TextPage({ kind }: TextPageProps) {
  const isPrivacy = kind === 'privacy'

  return (
    <main className="text-page">
      <Seo page={isPrivacy ? seoPages.privacy : seoPages.terms} />
      <Header />
      <article className="policy-content">
        <span className="eyebrow">Tomingle</span>
        <h1>{isPrivacy ? 'Privacy policy' : 'Terms of use'}</h1>
        <p className="policy-updated">Last updated: December 6, 2026</p>
        {isPrivacy ? (
          <>
            <section>
              <h2>Video and audio</h2>
              <p>
                Tomingle uses WebRTC to send video and audio directly between
                conversation participants. The signaling service does not record
                or store media. WebRTC and STUN can expose network address
                information to the other participant.
              </p>
            </section>
            <section>
              <h2>Social sign-in</h2>
              <p>
                Social sign-in is not available yet. The Google, Facebook, and
                Apple buttons are a preview only and do not send account
                information to those providers.
              </p>
            </section>
            <section>
              <h2>Text chat and connection data</h2>
              <p>
                Text chat is relayed through the signaling service and is not
                persisted by the application. The signaling service keeps
                anonymous connection identifiers and queue state in memory. It
                may process a client IP address temporarily
                in memory for connection limits and abuse prevention, but does
                not write raw IP addresses to logs or reports and does not use
                them for location lookup.
              </p>
            </section>
            <section>
              <h2>Optional country matching</h2>
              <p>
                Nearby matching is off by default. If you choose it, you select
                a country yourself; Tomingle does not use your IP address for
                location lookup, request precise device location, or collect
                coordinates. The selected country code is held in server memory
                for matchmaking and the current conversation only. It is not
                written to application logs, reports, or a database.
              </p>
              <p>
                The country is sent to the person you match with only when both
                people enable country sharing. No distance or exact location is
                shown. Country selection may be inaccurate, and nearby matching
                can fall back to matching anywhere after a short wait. Clear
                your country                 or turn off either option from chat preferences before searching.
              </p>
            </section>
            <section>
              <h2>Online count</h2>
              <p>
                The online indicator counts open signaling connections, which
                usually represent browser tabs rather than unique people. It
                reports aggregate online, waiting, and active-call counts and
                does not identify individual users.
              </p>
            </section>
            <section>
              <h2>Reports</h2>
              <p>
                Reports include the selected reason, optional note, timestamp,
                and anonymous participant identifiers. They are appended to a
                server-side JSONL file; reports do not include location, video,
                audio, or chat transcripts.
              </p>
            </section>
            <section>
              <h2>Local development</h2>
              <p>
                Hosting, report retention, access controls, and user support
                depend on how the operator deploys and configures the service.
                Review those settings before using Tomingle publicly.
              </p>
            </section>
          </>
        ) : (
          <>
            <section>
              <h2>Eligibility and safety</h2>
              <p>
                Tomingle is for adults 18 and older. Be respectful, do not
                harass, threaten, exploit, or share illegal content, and do not
                disclose personal or financial information to strangers.
              </p>
            </section>
            <section>
              <h2>Video conversations</h2>
              <p>
                You choose whether to enable your camera and microphone. You may
                skip a conversation, block the current participant, or leave at
                any time. Video and audio use peer-to-peer WebRTC; STUN may
                reveal network address information to the other participant.
              </p>
            </section>
            <section>
              <h2>Optional location choices</h2>
              <p>
                Nearby matching is off by default and uses only the country you
                select manually. No IP-based location lookup or precise device
                coordinates are used. You may opt in to show your country, and
                it is shared only when both conversation participants opt in.
                You can turn these choices off or clear your country from chat
                preferences before searching. See the <Link to="/privacy">Privacy policy</Link> for details.
              </p>
            </section>
            <section>
              <h2>Reports and enforcement</h2>
              <p>
                Reports are stored on the signaling server with an anonymous
                participant identifier, reason, optional note, and timestamp.
                The local development build has limited automated enforcement
                and is not a substitute for active moderation.
              </p>
            </section>
            <section>
              <h2>Development service</h2>
              <p>
                The development service is provided for testing and may be
                unavailable or unreliable. Do not use it to transmit sensitive
                information or expose it to the public internet.
              </p>
            </section>
          </>
        )}
      </article>
      <Footer />
    </main>
  )
}
