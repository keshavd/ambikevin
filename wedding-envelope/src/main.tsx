import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { PCFShadowMap } from 'three'
import { Envelope, type Stage } from './Envelope'
import { cameraZoom, invitation } from './invitation'
import '@fontsource/pinyon-script/latin-400.css'
import './style.css'

const audioBase = import.meta.env.BASE_URL + 'audio/'
const photoBase = import.meta.env.BASE_URL + 'photos/'

function App() {
  const [stage, setStage] = useState<Stage>('loading')
  const [playing, setPlaying] = useState(false)
  const action = useRef<(() => void) | null>(null)
  const arrival = useRef<HTMLDivElement>(null)
  const announcement = useRef<HTMLElement>(null)
  const music = useRef<HTMLAudioElement>(null)
  const foley = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    if (stage === 'opened') announcement.current?.focus({ preventScroll: true })
  }, [stage])

  const playMusic = () => {
    void music.current?.play().catch(() => setPlaying(false))
  }

  const open = () => {
    if (stage !== 'closed' || !action.current) return
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void foley.current?.play().catch(() => {})
    }
    playMusic()
    action.current()
  }

  const toggleMusic = () => {
    if (!playing) {
      playMusic()
      return
    }
    music.current?.pause()
    foley.current?.pause()
  }

  return <main className="stage" data-stage={stage}>
    <Canvas orthographic shadows={{ type: PCFShadowMap }}
      camera={{ position: [0, 0, 14], zoom: cameraZoom, near: .1, far: 80 }}
      style={{ position: 'absolute', inset: 0 }}
      dpr={[1, 1.75]} frameloop="demand" gl={{alpha: true, antialias: true}}
      onCreated={({ gl }) => { gl.transmissionResolutionScale = .5 }}
      fallback={<p className="fallback">A WebGL-enabled browser is required to open the envelope.</p>}>
      <Envelope api={action} onStage={setStage} arrival={arrival} announcement={announcement} />
    </Canvas>

    <div className="arrival" ref={arrival} aria-hidden={stage === 'opening' || stage === 'opened'}>
      <header className="arrival-heading">
        <p className="eyebrow">Save the Dates</p>
        <h1>Ambi <i>&amp;</i> Kev</h1>
      </header>
      <button className="envelope-button" aria-label="Open the wedding invitation"
        disabled={stage !== 'closed'} onClick={open}>
        <span>{stage === 'loading' ? 'Loading' : 'Tap to open'}</span>
      </button>
    </div>

    <article className="announcement" ref={announcement} tabIndex={-1}
      aria-labelledby="couple" aria-hidden={stage !== 'opened'}
      inert={stage !== 'opened'}>
      <div className="letter-copy">
        <p className="eyebrow">Save the Dates</p>
        <h1 id="couple">
          <span>{invitation.names[0]}</span>
          <i>&amp;</i>
          <span>{invitation.names[1]}</span>
        </h1>
        <div className="letter-photos">
          <div className="photo-portrait">
            <img src={photoBase + 'ambi-kev-portrait.webp'} width={900} height={1200} decoding="async"
              alt="Ambi and Kev in blue and ivory outfits, sharing a kiss." />
          </div>
          <div className="photo-toronto">
            <img src={photoBase + 'ambi-kev-toronto.webp'} width={1200} height={800} decoding="async"
              alt="Ambi and Kev together on the water with the Toronto skyline behind them." />
          </div>
        </div>
        <div className="letter-events">
          {invitation.events.map(event => <section key={event.isoDate}>
            <h2>{event.title}</h2>
            <time dateTime={event.isoDate}>{event.date}</time>
          </section>)}
        </div>
        <p className="location">{invitation.location}</p>
        <p className="invitation-note">Formal invitation to follow.</p>
      </div>
    </article>

    {(stage === 'opening' || stage === 'opened') &&
      <button className="music-control" onClick={toggleMusic}>
        {playing ? 'Pause music' : 'Play music'}
      </button>}

    <audio ref={music} preload="auto"
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)} onError={() => setPlaying(false)}>
      <source src={audioBase + 'invitation-harp-cued.webm'} type={'audio/webm; codecs="opus"'} />
      <source src={audioBase + 'invitation-harp-cued.mp3'} type="audio/mpeg" />
    </audio>
    <audio ref={foley} preload="auto" src={audioBase + 'wax-and-paper.mp3'} />
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
