import { ArrowRight, Camera, Lock, MicOff, PhoneOff, ShieldCheck, SkipForward, Users, Video } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { OnlineIndicator } from '../components/OnlineIndicator'
import { usePresence } from '../hooks/usePresence'

export function Home() {
  const navigate = useNavigate()
  const onlineCount = usePresence()

  return (
    <main className="home">
      <Header />
      <section className="hero-section">
        <div className="hero-copy">
          <div className="hero-eyebrow-row">
            <div className="eyebrow"><span className="status-dot" /> Peer-to-peer video chat</div>
            <OnlineIndicator online={onlineCount} />
          </div>
          <h1>Meet someone<br /><em>unexpected.</em></h1>
          <p className="hero-lede">
            A spontaneous way to meet new people through video. Start a conversation,
            share a moment, and leave whenever you like.
          </p>
          <Button className="hero-cta" size="lg" onClick={() => navigate('/chat')}>
            <Video size={20} aria-hidden="true" /> Start video chat <ArrowRight size={20} aria-hidden="true" />
          </Button>
          <div className="trust-row">
            <span><ShieldCheck size={18} aria-hidden="true" /> Skip or leave anytime</span>
            <span><Lock size={18} aria-hidden="true" /> Peer-to-peer video</span>
          </div>
        </div>
        <div className="hero-preview" aria-label="Illustrative video chat preview">
          <div className="preview-bar">
            <span className="preview-label">PREVIEW</span>
            <span className="preview-time">1:1 video</span>
          </div>
          <div className="preview-person">
            <div className="portrait" aria-hidden="true"><div className="portrait-head" /><div className="portrait-body" /></div>
            <div className="person-card">
              <span className="person-avatar" aria-hidden="true">V</span>
              <div><strong>Remote participant</strong><small>Peer-to-peer video</small></div>
            </div>
          </div>
          <div className="preview-local"><Camera size={20} aria-hidden="true" /><span>You</span></div>
          <div className="preview-controls" aria-hidden="true">
            <span><MicOff size={18} /></span>
            <span className="preview-next"><SkipForward size={18} /> Next</span>
            <span><PhoneOff size={18} /></span>
          </div>
        </div>
      </section>
      <section className="how-section" id="safety">
        <div className="section-heading">
          <span>How it works</span>
          <h2>One real conversation at a time.</h2>
        </div>
        <div className="steps">
          <article>
            <span className="step-number">01</span>
            <div className="step-icon"><Camera size={20} aria-hidden="true" /></div>
            <h3>Choose to connect</h3>
            <p>Allow camera and microphone access when you’re ready to talk.</p>
          </article>
          <article>
            <span className="step-number">02</span>
            <div className="step-icon"><Users size={20} aria-hidden="true" /></div>
            <h3>Meet someone new</h3>
            <p>Join the queue and get matched with another person who is waiting.</p>
          </article>
          <article>
            <span className="step-number">03</span>
            <div className="step-icon"><SkipForward size={20} aria-hidden="true" /></div>
            <h3>Stay or move on</h3>
            <p>Continue the conversation, skip to another person, or leave.</p>
          </article>
        </div>
      </section>
      <Footer />
    </main>
  )
}
