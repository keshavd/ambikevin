import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { Envelope, type Stage } from './Envelope'
import { invitation } from './invitation'
import '@fontsource/pinyon-script/latin-400.css'
import './style.css'

function App() {
  const [stage, setStage] = useState<Stage>('loading')
  const action = useRef<(() => void) | null>(null)
  return <main>
    <header>
      <span className="mark" aria-hidden="true">✧</span>
      <span>A STATIONERY STUDY</span>
    </header>
    <section className="experience" aria-labelledby="title">
      <div className="heading">
        <h1 id="title">The Envelope</h1>
        <p>Burgundy paper. Antique gold wax.</p>
      </div>
      <div className="stage" data-stage={stage}>
        <Canvas orthographic camera={{ position: [0, 0, 14], zoom: 96, near: .1, far: 80 }}
          dpr={[1, 1.75]} frameloop="demand" gl={{alpha: true, antialias: true}}
          onCreated={({ gl }) => { gl.transmissionResolutionScale = .5 }}
          fallback={<p className="fallback">A WebGL-enabled browser is required to view the envelope.</p>}>
          <Envelope api={action} onStage={setStage} />
        </Canvas>
        <button className="surface" aria-label="Open the sealed envelope" tabIndex={-1}
          disabled={stage !== 'closed'} onClick={() => action.current?.()} />
      </div>
      <div className="controls">
        <button className="action" disabled={stage === 'opening' || stage === 'loading'} onClick={() => action.current?.()}>
          {stage === 'opened' ? 'Reset envelope' : stage === 'opening' ? 'Opening…' : 'Open envelope'}
        </button>
        <p aria-live="polite">
          {stage === 'opened' ? <>The invitation is revealed.
            <span className="sr-only"> Save the date. {invitation.names} are getting married on {invitation.date} at {invitation.venue}, {invitation.location}. Formal invitation to follow.</span>
          </> : stage === 'opening' ? 'Opening the invitation…'
            : stage === 'loading' ? 'Loading the envelope…' : 'Select the seal to open'}
        </p>
      </div>
    </section>
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
