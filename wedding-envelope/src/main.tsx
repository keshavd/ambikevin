import { GuestDetails } from "./GuestDetails"
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { PCFShadowMap } from 'three'
import { Envelope, type Stage } from './Envelope'
import { cameraZoom, invitation } from './invitation'
import '@fontsource/alex-brush/latin-400.css'
import './style.css'

const audioBase = import.meta.env.BASE_URL + 'audio/'
const photoBase = import.meta.env.BASE_URL + 'photos/'
const calendarBase = import.meta.env.BASE_URL + 'calendar/'
const envelopePreview = import.meta.env.BASE_URL + 'textures/envelope-preview.webp'
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const webmAudio = audioBase + 'invitation-harp-cued.webm'
const mp3Audio = audioBase + 'invitation-harp-cued.mp3'
const supportsWebmAudio = Boolean(
  document.createElement('audio').canPlayType('audio/webm; codecs="opus"'),
)
const primaryAudio = appleMobile || !supportsWebmAudio ? mp3Audio : webmAudio
const fallbackAudio = primaryAudio === webmAudio ? mp3Audio : supportsWebmAudio ? webmAudio : null

function App() {
  const [stage, setStage] = useState<Stage>('loading')
  const [playing, setPlaying] = useState(false)
  const action = useRef<(() => void) | null>(null)
  const arrival = useRef<HTMLDivElement>(null)
  const announcement = useRef<HTMLElement>(null)
  const music = useRef<HTMLAudioElement>(null)
  const musicRequested = useRef(false)
  const foley = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    if (stage === 'opened') announcement.current?.focus({ preventScroll: true })
  }, [stage])

  const recoverMusic = (audio: HTMLAudioElement) => {
    setPlaying(false)
    if (!fallbackAudio || audio.getAttribute('src') !== primaryAudio) return
    audio.src = fallbackAudio
    if (musicRequested.current) startMusic(audio)
  }

  const startMusic = (audio: HTMLAudioElement) => {
    const source = audio.getAttribute('src')
    void audio.play().catch((error: DOMException) => {
      if (audio.getAttribute('src') !== source || error.name === 'AbortError') return
      if (error.name === 'NotSupportedError') recoverMusic(audio)
      else setPlaying(false)
    })
  }

  const playMusic = () => {
    musicRequested.current = true
    if (music.current) startMusic(music.current)
  }

  const open = () => {
    if (stage !== 'closed' || !action.current) return
    playMusic()
    // Allow the music to own the audio session on mobile WebKit.
    if (!appleMobile && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void foley.current?.play().catch(() => {})
    }
    action.current()
  }

  const toggleMusic = () => {
    if (!playing) {
      playMusic()
      return
    }
    musicRequested.current = false
    music.current?.pause()
    foley.current?.pause()
  }

  return <><main className="stage" data-stage={stage}>
    <Canvas orthographic shadows={{ type: PCFShadowMap }}
      camera={{ position: [0, 0, 14], zoom: cameraZoom, near: .1, far: 80 }}
      style={{ position: 'absolute', inset: 0 }}
      dpr={[1, 1.75]} frameloop="demand" gl={{alpha: true, antialias: true}}
      fallback={<p className="fallback">A WebGL-enabled browser is required to open the envelope.</p>}>
      <Envelope api={action} onStage={setStage} arrival={arrival} announcement={announcement} />
    </Canvas>

    <div className="arrival" ref={arrival} aria-hidden={stage === 'opening' || stage === 'opened'}>
      <header className="arrival-heading">
        <p className="eyebrow">Save the Dates</p>
        <h1>Ambi <i>&amp;</i> Kevin</h1>
      </header>
      {stage === 'loading' && <img className="envelope-preview" src={envelopePreview}
        width={820} height={588} alt="" fetchPriority="high" />}
      <button className="envelope-button" aria-label="Open the wedding invitation"
        disabled={stage !== 'closed'} onClick={open}>
        <span>{stage === 'loading' ? 'Loading' : 'Tap to open'}</span>
      </button>
    </div>

    <article className="announcement" ref={announcement} tabIndex={-1}
      aria-labelledby="couple" aria-hidden={stage !== 'opened'}
      inert={stage !== 'opened'}>
      {(stage === 'opening' || stage === 'opened') && <div className="letter-copy">
        <p className="eyebrow">Save the Dates</p>
        <h1 id="couple" aria-label={invitation.names.join(' & ')}>
          <span>{invitation.names[0]}</span>
          <i>&amp;</i>
          <span>{invitation.names[1]}</span>
        </h1>
        <img className="letter-hero" src={photoBase + 'ambi-kev-toronto.webp'} width={1200} height={800} decoding="async"
          alt="Ambi and Kevin together on the water with the Toronto skyline behind them." />
        <div className="letter-events">
          {invitation.events.map(event => <section key={event.isoDate}>
            <h2>{event.title}</h2>
            <a href={calendarBase + event.calendarFile} download
              aria-label={`${event.date} — add ${event.title} to calendar`} title="Download calendar event">
              <time dateTime={event.isoDate}>{event.date}</time>
            </a>
          </section>)}
        </div>
        <p className="location">{invitation.location}</p>
        <p className="invitation-note">Formal invitation to follow.</p>
        <GuestDetails />
      </div>}
    </article>

    {(stage === 'opening' || stage === 'opened') && (
      <footer className="page-footer">
        {stage === 'opened' && (
          <a className="contact-info" href="mailto:contact@ambikevin.ca">
            <span className="contact-label">Get in touch</span>
            <span className="contact-email">contact@ambikevin.ca</span>
          </a>
        )}
        <button className="music-control" onClick={toggleMusic}>
          {playing ? 'Pause music' : 'Play music'}
        </button>
      </footer>
    )}

    <audio ref={music} src={primaryAudio} preload={stage === 'loading' ? 'none' : 'auto'}
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => { musicRequested.current = false; setPlaying(false) }}
      onError={event => recoverMusic(event.currentTarget)} />
    {!appleMobile && <audio ref={foley} preload={stage === 'loading' ? 'none' : 'auto'} src={audioBase + 'wax-and-paper.mp3'} />}
  </main><div id="stationery" /></>
}
createRoot(document.getElementById('root')!).render(<App />)
