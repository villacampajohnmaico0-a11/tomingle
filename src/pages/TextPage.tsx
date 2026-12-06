import { Footer } from '../components/Footer'
import { Header } from '../components/Header'

type PolicyKind = 'privacy' | 'terms'

interface TextPageProps {
  kind: PolicyKind
}

export function TextPage({ kind }: TextPageProps) {
  const isPrivacy = kind === 'privacy'

  return (
    <main className="text-page">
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
              <h2>Text chat and connection data</h2>
              <p>
                Text chat is relayed through the signaling service and is not
                persisted by the application. The local development server keeps
                anonymous connection identifiers and queue state in memory.
              </p>
            </section>
            <section>
              <h2>Reports</h2>
              <p>
                Reports include the selected reason, optional note, timestamp,
                and anonymous participant identifiers. They are appended to a
                server-side JSONL file; reports do not include video, audio, or
                chat transcripts.
              </p>
            </section>
            <section>
              <h2>Local development</h2>
              <p>
                The current development server is intended for local testing.
                Production hosting, retention, access controls, and user support
                must be configured by the operator before public use.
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
