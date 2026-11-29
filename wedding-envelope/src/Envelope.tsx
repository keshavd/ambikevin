import { useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { flapGeometry, flexFlap, paperTextures, sheet } from './paper'
import { engravedLine, sprig, waxGeometry } from './seal'

export type Stage = 'closed' | 'opening' | 'opened'

const rectangle = (w: number, h: number): [number, number][] => [
  [-w, -h], [w, -h], [w, h], [-w, h],
]

export function Envelope({api, onStage}: {
  api: React.RefObject<(() => void) | null>
  onStage: (stage: Stage) => void
}) {
  const assembly = useRef<THREE.Group>(null!)
  const folding = useRef<THREE.Group>(null!)
  const seal = useRef<THREE.Group>(null!)
  const card = useRef<THREE.Group>(null!)
  const size = useThree(state => state.size)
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
      pocket: sheet([[-2.60,-1.65],[2.60,-1.65],[2.60,.69],[1.08,.12],[.24,-.24],[-.13,-.27],[-1.05,.11],[-2.60,.69]], .031, .015),
      fold: flapGeometry(),
      card: sheet(rectangle(2.28,1.43), .039, .023),
      wax: waxGeometry(),
      sprig: sprig.map(points => engravedLine(points, .013)),
      burgundy: paper('#6f1e35'),
      side: paper('#70192f'),
      lower: paper('#752039'),
      flap: paper('#79233b'),
      ivory: paper('#f3e2c6', .025),
      borderInk: new THREE.MeshStandardMaterial({color: '#c4a47b', roughness: .81}),
      gold: new THREE.MeshStandardMaterial({color: '#b27b35', metalness: .67, roughness: .34}),
      stamp: new THREE.MeshStandardMaterial({color: '#bd8841', metalness: .58, roughness: .43}),
    }
  }, [])
  const scale = Math.min(size.width / 820, size.height / 555, 1.32)

  useLayoutEffect(() => {
    const rest = (model.fold.attributes.position.array as Float32Array).slice()
    const bend = { tension: 0 }
    const refresh = () => flexFlap(model.fold, rest, bend.tension)
    refresh()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeline = gsap.timeline({
      paused: true,
      onComplete: () => onStage('opened'),
    })
    timeline
      .to(bend, { tension: .72, duration: .32, ease: 'sine.inOut', onUpdate: refresh }, 0)
      .to(seal.current.position, { x: .27, y: -.61, z: .53, duration: .38, ease: 'power2.out' }, .15)
      .to(seal.current.rotation, { x: .44, y: -.58, z: .22, duration: .52 }, .15)
      .to(seal.current.position, { x: 1.32, y: -1.30, z: .36, duration: .65, ease: 'power2.out' }, .51)
      .to(seal.current.rotation, { x: .014, y: .02, z: -.24, duration: .65 }, .51)
      .to(folding.current.rotation, { x: -2.91, duration: 1.1, ease: 'power2.inOut' }, .29)
      .to(bend, { tension: -.20, duration: .64, ease: 'sine.inOut', onUpdate: refresh }, .34)
      .to(bend, { tension: 0, duration: .51, ease: 'power2.out', onUpdate: refresh }, .98)
      .to(card.current.position, { y: 1.72, z: .12, duration: 1.22, ease: 'power2.inOut' }, 1.05)
      .to(card.current.rotation, { z: -.036, duration: .85, ease: 'sine.inOut' }, 1.4)
      .to(assembly.current.position, { y: -.93, duration: 1.44, ease: 'power2.inOut' }, .78)
      .to(assembly.current.rotation, { x: .079, z: -.054, duration: 1.4, ease: 'power2.inOut' }, .78)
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
  }, [api, model, onStage])

  return <>
    <ambientLight intensity={.29} />
    <directionalLight position={[-3, 5, 7]} intensity={2.55} />
    <Environment resolution={128}>
      <Lightformer intensity={3.1} color="#fff1de" position={[-3,4,5]} scale={[6,4,1]} target={[0,0,0]} />
      <Lightformer intensity={1.15} color="#fff8f0" position={[4,1,3]} scale={[3,6,1]} target={[0,0,0]} />
      <Lightformer intensity={.7} color="#fff3e8" position={[0,-4,4]} scale={[5,2,1]} target={[0,0,0]} />
    </Environment>
    <group scale={scale}>
      <ContactShadows position={[.10,-.09,-.31]} rotation={[Math.PI / 2,0,0]}
        scale={[11,9]} far={2.8} resolution={512} opacity={.66} blur={3.1} color="#49342b" />
      <group ref={assembly} rotation={[.055,-.04,-.048]}>
        <mesh geometry={model.backing} material={model.burgundy} position-z={-.095} />
        <group ref={card} position={[0,-.10,-.032]}>
          <mesh geometry={model.card} material={model.ivory} />
          {[1, .975].map(factor => <group key={factor} scale={factor} position-z={.044}>
            {[-1,1].map(side => <group key={side}>
              <mesh position-y={side * 1.23} material={model.borderInk}><boxGeometry args={[4.15,.009,.002]} /></mesh>
              <mesh position-x={side * 2.075} material={model.borderInk}><boxGeometry args={[.009,2.46,.002]} /></mesh>
            </group>)}
          </group>)}
        </group>
        <mesh geometry={model.left} material={model.side} position-z={.151} />
        <mesh geometry={model.right} material={model.side} position-z={.155} />
        <mesh geometry={model.pocket} material={model.lower} position-z={.19} />
        <group ref={folding} position={[0,1.657,.357]}>
          <mesh geometry={model.fold} material={model.flap} />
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
