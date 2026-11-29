import { useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { flapGeometry, flexFlap, paperTextures, sheet } from './paper'
import { cardHeight, cardWidth, invitationInk } from './invitation'
import { engravedLine, sprig, waxGeometry } from './seal'

export type Stage = 'closed' | 'opening' | 'opened'

const rectangle = (w: number, h: number): [number, number][] => [
  [-w, -h], [w, -h], [w, h], [-w, h],
]

const hingeY = 1.657
const hingeZ = -.07
const foldDepth = .427
const cardDepth = .039
const cardBevel = .023

export function Envelope({api, onStage}: {
  api: React.RefObject<(() => void) | null>
  onStage: (stage: Stage) => void
}) {
  const assembly = useRef<THREE.Group>(null!)
  const folding = useRef<THREE.Group>(null!)
  const seal = useRef<THREE.Group>(null!)
  const card = useRef<THREE.Group>(null!)
  const size = useThree(state => state.size)
  const invalidate = useThree(state => state.invalidate)
  const model = useMemo(() => {
    const texture = paperTextures()
    const paper = (color: string, bumpScale = .045) => new THREE.MeshStandardMaterial({
      color, map: texture.color, bumpMap: texture.bump, roughnessMap: texture.bump,
      bumpScale, roughness: .99, metalness: 0,
    })
    return {
      backing: sheet(rectangle(2.62, 1.66), .037, .024),
      left: sheet([[-2.61,-1.64], [-.13,-.48], [-2.61,1.64]], .019, .015),
      right: sheet([[2.61,-1.64], [.13,-.48], [2.61,1.64]], .019, .015),
      pocket: sheet([[-2.60,-1.65],[2.60,-1.65],[2.60,.69],[1.08,.23],[.24,-.02],[-.13,-.04],[-1.05,.21],[-2.60,.69]], .031, .015),
      fold: flapGeometry(),
      card: sheet(rectangle(cardWidth / 2, cardHeight / 2), cardDepth, cardBevel),
      wax: waxGeometry(),
      sprig: sprig.map(points => engravedLine(points, .013)),
      burgundy: paper('#6f1e35'),
      side: paper('#70192f'),
      lower: paper('#752039'),
      flap: paper('#79233b'),
      ivory: paper('#f7e9d2', .025),
      gold: new THREE.MeshStandardMaterial({color: '#b27b35', metalness: .67, roughness: .34}),
      stamp: new THREE.MeshStandardMaterial({color: '#bd8841', metalness: .58, roughness: .43}),
    }
  }, [])
  const ink = useMemo(invitationInk, [])
  const scale = Math.min(size.width / 570, size.height / 560, 1.32)

  useLayoutEffect(() => {
    let mounted = true
    document.fonts.load('200px "Pinyon Script"').then(() => {
      if (mounted) {
        ink.paint()
        invalidate()
      }
    }).catch(() => {})
    return () => {
      mounted = false
      ink.texture.dispose()
    }
  }, [ink, invalidate])

  useLayoutEffect(() => {
    const rest = (model.fold.attributes.position.array as Float32Array).slice()
    const bend = { tension: 0 }
    const refresh = () => flexFlap(model.fold, rest, bend.tension)
    refresh()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeline = gsap.timeline({
      paused: true,
      onUpdate: invalidate,
      onComplete: () => onStage('opened'),
    })
    timeline
      .to(bend, { tension: .16, duration: .16, ease: 'sine.inOut', onUpdate: refresh }, 0)
      .to(seal.current.position, { z: .411, duration: .16, ease: 'sine.inOut' }, 0)
      .to(seal.current.position, { x: .27, y: -.61, z: .53, duration: .35, ease: 'power2.out' }, .16)
      .to(seal.current.rotation, { x: .44, y: -.58, z: .22, duration: .35 }, .16)
      .to(seal.current.position, { x: 1.32, y: -1.30, z: .36, duration: .65, ease: 'power2.out' }, .51)
      .to(seal.current.rotation, { x: .014, y: .02, z: -.24, duration: .65 }, .51)
      .to(folding.current.rotation, { x: -Math.PI + .07, duration: 1.1, ease: 'power2.inOut' }, .29)
      .to(bend, { tension: -.20, duration: .64, ease: 'sine.inOut', onUpdate: refresh }, .34)
      .to(bend, { tension: 0, duration: .51, ease: 'power2.out', onUpdate: refresh }, .98)
      // Keep the card in the pocket's depth channel and lift only after the flap has cleared it.
      .to(card.current.position, { y: 1.47, duration: 1.02, ease: 'power2.inOut' }, 1.49)
      .to(assembly.current.position, { y: -.93, duration: 1.65, ease: 'power2.inOut' }, .78)
      .to(assembly.current.rotation, { x: .066, y: 0, z: -.018, duration: 1.55, ease: 'power2.inOut' }, .78)
    api.current = () => {
      if (timeline.isActive()) return
      if (timeline.progress() === 1) {
        timeline.pause(0)
        onStage('closed')
        return
      }
      onStage('opening')
      if (reduced) timeline.progress(1)
      else timeline.play(0)
    }
    return () => {
      api.current = null
      timeline.kill()
    }
  }, [api, invalidate, model, onStage])

  return <>
    <ambientLight intensity={.29} />
    <directionalLight position={[-3, 5, 7]} intensity={2.55} />
    <Environment resolution={128}>
      <Lightformer intensity={3.1} color="#fff1de" position={[-3,4,5]} scale={[6,4,1]} target={[0,0,0]} />
      <Lightformer intensity={1.15} color="#fff8f0" position={[4,1,3]} scale={[3,6,1]} target={[0,0,0]} />
      <Lightformer intensity={.7} color="#fff3e8" position={[0,-4,4]} scale={[5,2,1]} target={[0,0,0]} />
    </Environment>
    <group scale={scale}>
      <ContactShadows position={[.10,-.12,-.79]} rotation={[Math.PI,0,0]}
        scale={[8,7]} far={2.2} resolution={256} smooth={false} opacity={.32} blur={2.9} color="#49342b" />
      <group ref={assembly} rotation={[.055,-.04,-.048]}>
        <mesh geometry={model.backing} material={model.burgundy} position-z={-.095} />
        <group ref={card} position={[0,-.10,.006]}>
          <mesh geometry={model.card} material={model.ivory} />
          <mesh position-z={cardDepth + cardBevel + .001}>
            <planeGeometry args={[cardWidth, cardHeight]} />
            <meshStandardMaterial map={ink.texture} roughness={.95} transparent depthWrite={false} />
          </mesh>
        </group>
        <mesh geometry={model.left} material={model.side} position-z={.151} />
        <mesh geometry={model.right} material={model.side} position-z={.155} />
        <mesh geometry={model.pocket} material={model.lower} position-z={.19} />
        <group ref={folding} position={[0,hingeY,hingeZ]}>
          <mesh position={[0,0,foldDepth / 2]} material={model.flap}>
            <boxGeometry args={[5.248,.019,foldDepth]} />
          </mesh>
          <mesh geometry={model.fold} material={model.flap} position-z={foldDepth} />
        </group>
        <group ref={seal} position={[.01,-.28,.344]} rotation={[.025,-.042,.12]}>
          <mesh geometry={model.wax} material={model.gold} />
          <mesh position-z={.027} material={model.stamp}><torusGeometry args={[.322,.009,10,100]} /></mesh>
          <mesh position-z={.024} material={model.stamp}><torusGeometry args={[.291,.005,8,100]} /></mesh>
          {model.sprig.map((geometry, index) => <mesh key={index} geometry={geometry} material={model.stamp} />)}
        </group>
      </group>
    </group>
  </>
}
