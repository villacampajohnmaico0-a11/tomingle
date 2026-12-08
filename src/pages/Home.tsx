import { ArrowRight, Camera, LockKeyhole, ShieldCheck, SkipForward, Users, Video } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, type AuthProviderName } from '../auth'
import { Button } from '../components/Button'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { LeftArt } from '../components/LeftArt'
import { OnlineIndicator } from '../components/OnlineIndicator'
import { RightArt } from '../components/RightArt'
import { Seo } from '../components/Seo'
import { usePresence } from '../hooks/usePresence'
import { faqItems, seoPages } from '../seo-data'

const socialProviders: { id: AuthProviderName; label: string }[] = [
  { id: 'google', label: 'Google' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'apple', label: 'Apple' },
]

function SocialMark({ provider }: { provider: AuthProviderName }) {
  if (provider === 'google') {
    return (
      <svg className="social-mark" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.91 3.28-4.73 3.28-8.09Z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" />
        <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88l3.69-2.84Z" />
        <path fill="#EA4335" d="M12 4.37c1.62 0 3.06.56 4.21 1.67l3.15-3.15C17.45.99 14.97 0 12 0A11 11 0 0 0 2.15 7.06l3.69 2.84C6.71 7.3 9.14 4.37 12 4.37Z" />
      </svg>
    )
  }

  if (provider === 'facebook') {
    return (
      <svg className="social-mark" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#1877F2" />
        <path fill="#FFFFFF" d="M13.45 24V13.07h3.67l.55-4.27h-4.22V6.08c0-1.24.34-2.08 2.11-2.08h2.25V.19C17.42.07 16.03 0 14.41 0 11.02 0 8.7 2.07 8.7 5.87V8.8H5.02v4.27H8.7V24h4.75Z" />
      </svg>
    )
  }

  return (
    <svg className="social-mark social-mark--apple" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M16.37 1.43c0 1.14-.42 2.24-1.25 3.17-.98 1.07-2.23 1.69-3.2 1.58-.11-1.09.34-2.25 1.2-3.2.95-1.08 2.48-1.82 3.25-1.55ZM20.2 17.87c-.58 1.29-.86 1.87-1.61 3.01-1.05 1.58-2.53 3.55-4.37 3.57-1.63.02-2.05-1.06-4.27-1.05-2.22.01-2.68 1.07-4.31 1.05-1.84-.02-3.24-1.8-4.29-3.38-2.93-4.44-3.25-9.65-1.43-12.43 1.3-1.98 3.36-3.14 5.3-3.14 1.98 0 3.22 1.09 4.86 1.09 1.59 0 2.56-1.1 4.85-1.1 1.72 0 3.54.94 4.84 2.57-4.26 2.34-3.57 8.42.63 9.81Z" />
    </svg>
  )
}

export function Home() {
  const navigate = useNavigate()
  const location = useLocation()
  const infoPanelRef = useRef<HTMLDetailsElement>(null)
  const onlineCount = usePresence()
  const { notice, clearNotice, signInWithProvider } = useAuth()

  useEffect(() => {
    if (location.hash !== '#safety') return
    const panel = infoPanelRef.current
    if (!panel) return
    panel.open = true
    requestAnimationFrame(() => document.getElementById('safety')?.scrollIntoView({ block: 'start' }))
  }, [location.hash])

  return (
    <main className="home">
      <Seo page={seoPages.home} />
      <Header />
      <section className="home-stage" aria-label="Meet someone new">
        <div className="home-art-zone home-art-zone--left"><LeftArt /></div>
        <div className="home-center-wrap">
          <div className="home-center">
            <div className="hero-eyebrow-row">
              <span className="eyebrow"><span className="status-dot" /> Peer-to-peer video chat</span>
              <OnlineIndicator online={onlineCount} />
            </div>
            <h1>Random video chat,<br /><em>real conversations.</em></h1>
            <p className="hero-lede">Looking for an Omegle alternative? Talk to strangers and meet someone new in a spontaneous, browser-based video chat.</p>
            <Button className="hero-cta" size="lg" onClick={() => navigate('/chat')}>
              <Video size={20} aria-hidden="true" /> Start video chat <ArrowRight size={20} aria-hidden="true" />
            </Button>
            <div className="social-divider"><span>or continue with</span></div>
            <div className="social-login-options" aria-label="Social sign-in options">
              {socialProviders.map(({ id, label }) => (
                <Button
                  key={id}
                  className="social-login-button"
                  variant="secondary"
                  aria-label={`Continue with ${label}`}
                  onClick={() => { void signInWithProvider(id) }}
                >
                  <SocialMark provider={id} />
                  <span>{label}</span>
                </Button>
              ))}
            </div>
            {notice && (
              <p className="auth-notice" role="status" aria-live="polite">
                {notice}
                <Button variant="ghost" size="sm" onClick={clearNotice} aria-label="Dismiss sign-in notice">×</Button>
              </p>
            )}
            <p className="home-legal">
              By continuing you confirm you are 18+ and agree to the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.
            </p>
            <div className="trust-row">
              <span><ShieldCheck size={17} aria-hidden="true" /> Skip anytime</span>
              <span><LockKeyhole size={17} aria-hidden="true" /> Peer-to-peer video</span>
            </div>
          </div>
          <div className="how-strip" aria-label="How it works">
            <span><Camera size={15} aria-hidden="true" /><b>1</b> Allow camera</span>
            <span><Users size={15} aria-hidden="true" /><b>2</b> Get matched</span>
            <span><SkipForward size={15} aria-hidden="true" /><b>3</b> Skip anytime</span>
          </div>
        </div>
        <div className="home-art-zone home-art-zone--right"><RightArt /></div>
      </section>
      <details className="home-info-panel" ref={infoPanelRef}>
        <summary>
          <span>How Tomingle works</span>
          <span className="home-info-panel-close" aria-hidden="true">Close ×</span>
        </summary>
        <article className="home-seo-content">
          <section aria-labelledby="how-it-works-heading">
            <h2 id="how-it-works-heading">How random video chat works</h2>
            <p>
              Starting a conversation is simple. Choose video chat, confirm that you are an adult, and allow camera or microphone access when you are ready. Tomingle connects you with another person who is available, so you can begin talking without setting up a profile or sharing a public username.
            </p>
            <p>
              Every chat is a chance to meet someone with a different story, interest, or perspective. If the conversation is not a fit, use the skip control to move on, or leave the chat at any time. You decide when to connect and when to stop.
            </p>
          </section>
          <section aria-labelledby="features-heading">
            <h2 id="features-heading">A simple Omegle alternative</h2>
            <p>
              Tomingle is a free, browser-based way to meet people through random video chat. There is no account required to start. Video and audio use WebRTC to connect participants directly when network conditions allow, while text chat is available alongside the call. Choose your camera and microphone in the chat settings.
            </p>
            <p>
              Prefer a little context before you connect? Optional country matching lets you select a country yourself. It is off by default, and sharing your selected country is optional too. Tomingle does not use precise device location for this feature.
            </p>
          </section>
          <section id="safety" aria-labelledby="safety-heading">
            <h2 id="safety-heading">Safety while you talk to strangers</h2>
            <p>
              Tomingle is intended for adults 18 and older. Be considerate, protect your personal information, and do not share financial details or anything you would not want a stranger to know. No random video chat service can guarantee the behavior of every participant, so trust your judgment and end a conversation that makes you uncomfortable.
            </p>
            <p>
              You can skip or leave a match, block the current participant, and send a report from the chat. Video and audio are not recorded by Tomingle’s signaling service. Peer-to-peer connections can expose network information to the person you are chatting with; read the <Link to="/privacy">Privacy Policy</Link> for details.
            </p>
          </section>
          <section className="home-faq" aria-labelledby="faq-heading">
            <h2 id="faq-heading">Frequently asked questions</h2>
            <div>
              {faqItems.map(({ question, answer }) => (
                <section key={question}>
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </section>
              ))}
            </div>
          </section>
        </article>
      </details>
      <Footer />
    </main>
  )
}
