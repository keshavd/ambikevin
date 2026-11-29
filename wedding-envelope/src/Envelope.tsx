import { useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Environment, Lightformer, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { laceTexture, laceUV } from './lace'
import { flapGeometry, flexFlap, sheet } from './paper'
import { cameraZoom, cardHeight, cardWidth } from './invitation'
import { engravedLine, monogram, waxGeometry } from './seal'

export type Stage = 'loading' | 'closed' | 'opening' | 'opened'

const rectangle = (w: number, h: number): [number, number][] => [
  [-w, -h], [w, -h], [w, h], [-w, h],
]

const hingeY = 1.657
const hingeZ = -.07
const foldDepth = .427
const cardDepth = .039
const cardBevel = .023
const foilWidth = cardWidth * .955
const foilHeight = cardHeight * .943
const textureBase = import.meta.env.BASE_URL + 'textures/paper-'
const paperSources = {
  map: textureBase + 'albedo.webp',
  normalMap: textureBase + 'normal.webp',
  roughnessMap: textureBase + 'roughness.webp',
  aoMap: textureBase + 'ao.webp',
}

export function Envelope({api, onStage, arrival, announcement}: {
  api: React.RefObject<(() => void) | null>
  onStage: (stage: Stage) => void
  arrival: React.RefObject<HTMLDivElement | null>
  announcement: React.RefObject<HTMLElement | null>
}) {
  const assembly = useRef<THREE.Group>(null!)
  const folding = useRef<THREE.Group>(null!)
  const seal = useRef<THREE.Group>(null!)
  const cardRig = useRef<THREE.Group>(null!)
  const card = useRef<THREE.Group>(null!)
  const presentation = useRef({ amount: 0 })
  const size = useThree(state => state.size)
  const invalidate = useThree(state => state.invalidate)
  const maps = useTexture(paperSources)
  const model = useMemo(() => {
    for (const [name, texture] of Object.entries(maps)) {
      texture.colorSpace = name === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.anisotropy = 8
      texture.channel = name === 'aoMap' ? 1 : 0
      texture.needsUpdate = true
    }
    const paper = (color: string, normalScale: number) => new THREE.MeshStandardMaterial({
      color, ...maps, normalScale: new THREE.Vector2(normalScale, normalScale),
      roughness: 1, aoMapIntensity: .48, metalness: 0,
    })
    const lace = (flapped: boolean) => {
      const texture = laceTexture(flapped, hingeY)
      return new THREE.MeshStandardMaterial({
        map: texture, bumpMap: texture, bumpScale: .027, roughness: .94,
        alphaTest: .27, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })
    }
    return {
      backing: sheet(rectangle(2.62, 1.66), .037, .024),
      left: laceUV(sheet([[-2.61,-1.64], [-.13,-.48], [-2.61,1.64]], .019, .015)),
      right: laceUV(sheet([[2.61,-1.64], [.13,-.48], [2.61,1.64]], .019, .015)),
      pocket: sheet([[-2.60,-1.65],[2.60,-1.65],[2.60,-1.37],[1.58,-.78],
        [.74,-.36],[.04,-.23],[-.74,-.36],[-1.58,-.78],[-2.60,-1.37]], .031, .015),
      fold: laceUV(flapGeometry(), hingeY),
      crease: sheet(rectangle(2.624, .0095), foldDepth, 0),
      card: sheet(rectangle(cardWidth / 2, cardHeight / 2), cardDepth, cardBevel),
      wax: waxGeometry(),
      monogram: monogram.map(points => engravedLine(points, .012)),
      envelope: paper('#deceb3', .58),
      side: paper('#c7b495', .58),
      lower: paper('#ebdfca', .58),
      flap: paper('#f0e5d3', .58),
      laceWings: lace(false),
      laceFlap: lace(true),
      ivory: paper('#f7e9d2', .46),
      gold: new THREE.MeshPhysicalMaterial({
        color: '#a66d29', metalness: .32, roughness: .30, clearcoat: .58,
        clearcoatRoughness: .22, transmission: .05, thickness: .11, ior: 1.46,
      }),
      stamp: new THREE.MeshPhysicalMaterial({
        color: '#bd8841', metalness: .30, roughness: .45, clearcoat: .20, clearcoatRoughness: .31,
      }),
      foil: new THREE.MeshPhysicalMaterial({
        color: '#cfa96e', metalness: .83, roughness: .33, clearcoat: .25, clearcoatRoughness: .24,
      }),
    }
  }, [maps])
  const scale = Math.min(size.width / 575, size.height / 740, 1.13)
  const letterScale = Math.min((size.width - 38) / (cameraZoom * cardWidth),
    (size.height - 90) / (cameraZoom * cardHeight), 1.66)
  const framing = useRef({ scale, letterScale })

  const syncLetter = useRef(() => {
    const { scale, letterScale } = framing.current
    const currentScale = THREE.MathUtils.lerp(scale, letterScale, presentation.current.amount)
    card.current.scale.setScalar(currentScale / scale)
    const y = -(cardRig.current.position.y + card.current.position.y) * scale * cameraZoom
    if (announcement.current) {
      announcement.current.style.transform =
        `translate(-50%, calc(-50% + ${y}px)) scale(${currentScale / letterScale})`
    }
  }).current

  useLayoutEffect(() => {
    framing.current = { scale, letterScale }
    if (announcement.current) {
      announcement.current.style.width = `${letterScale * cameraZoom * cardWidth}px`
      announcement.current.style.height = `${letterScale * cameraZoom * cardHeight}px`
    }
    arrival.current?.style.setProperty('--envelope-unit', `${scale * cameraZoom}px`)
    syncLetter()
    invalidate()
  }, [announcement, arrival, invalidate, letterScale, scale, syncLetter])

  useLayoutEffect(() => {
    const rest = (model.fold.attributes.position.array as Float32Array).slice()
    const bend = { tension: 0 }
    const refresh = () => flexFlap(model.fold, rest, bend.tension)
    refresh()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timeline = gsap.timeline({
      paused: true,
      onUpdate: () => {
        syncLetter()
        invalidate()
      },
      onComplete: () => {
        assembly.current.visible = false
        invalidate()
        onStage('opened')
      },
    })
    const envelopeMaterials = [model.envelope, model.side, model.lower, model.flap, model.gold, model.stamp, model.laceWings, model.laceFlap]
    timeline
      .to(arrival.current, { opacity: 0, y: -12, duration: .62, ease: 'sine.out' }, 0)
      .to(bend, { tension: .16, duration: .16, ease: 'sine.inOut', onUpdate: refresh }, 0)
      .to(seal.current.position, { z: .411, duration: .16, ease: 'sine.inOut' }, 0)
      .to(seal.current.position, { x: .27, y: -.61, z: .53, duration: .35, ease: 'power2.out' }, .16)
      .to(seal.current.rotation, { x: .44, y: -.58, z: .22, duration: .35 }, .16)
      .to(seal.current.position, { x: 1.32, y: -1.30, z: .36, duration: .65, ease: 'power2.out' }, .51)
      .to(seal.current.rotation, { x: .014, y: .02, z: -.24, duration: .65 }, .51)
      .to(folding.current.rotation, { x: -Math.PI + .07, duration: 1.1, ease: 'power2.inOut' }, .29)
      .to(bend, { tension: -.20, duration: .64, ease: 'sine.inOut', onUpdate: refresh }, .34)
      .to(bend, { tension: 0, duration: .51, ease: 'power2.out', onUpdate: refresh }, .98)
      // Keep both groups aligned until the card has slid clear of the pocket.
      .to([assembly.current.rotation, cardRig.current.rotation], {
        x: 0, y: 0, z: 0, duration: .64, ease: 'sine.inOut',
      }, .85)
      .to(card.current.position, { y: 3.32, duration: 1.19, ease: 'power2.inOut' }, 1.52)
      .to([assembly.current.position, cardRig.current.position], {
        y: -3.12, duration: 1.02, ease: 'power2.inOut',
      }, 1.69)
      .set(envelopeMaterials, { transparent: true }, 2.26)
      .to(envelopeMaterials, { opacity: 0, duration: .72, ease: 'sine.inOut' }, 2.26)
      .to(assembly.current.position, { y: -5.5, duration: .58, ease: 'power1.in' }, 2.71)
      .to(card.current.position, { y: 3.12, z: .28, duration: .79, ease: 'power2.out' }, 2.71)
      .to(presentation.current, { amount: 1, duration: .79, ease: 'power2.out' }, 2.71)
      .to(announcement.current, { opacity: 1, duration: .59, ease: 'sine.out' }, 2.91)
    api.current = () => {
      if (timeline.isActive() || timeline.progress() > 0) return
      onStage('opening')
      if (reduced) timeline.progress(1)
      else timeline.play(0)
    }
    onStage('closed')
    return () => {
      api.current = null
      timeline.kill()
    }
  }, [api, announcement, arrival, invalidate, model, onStage, syncLetter])

  return <>
    <ambientLight intensity={.12} />
    <directionalLight position={[-1.35, 2.05, 9]} intensity={2.25} castShadow
      shadow-mapSize={[512, 512]} shadow-camera-left={-5} shadow-camera-right={5}
      shadow-camera-top={5} shadow-camera-bottom={-6} shadow-bias={-.0003}
      shadow-radius={4} shadow-intensity={.62} />
    <directionalLight position={[5, 2, 1.6]} intensity={.72} color="#fff0dc" />
    <Environment resolution={128}>
      <Lightformer intensity={3.1} color="#fff1de" position={[-3,4,5]} scale={[6,4,1]} target={[0,0,0]} />
      <Lightformer intensity={1.6} color="#fff8f0" position={[5,4,2]} scale={[2,5,1]} target={[0,0,0]} />
      <Lightformer intensity={.7} color="#fff3e8" position={[0,-4,4]} scale={[5,2,1]} target={[0,0,0]} />
    </Environment>
    <mesh receiveShadow position-z={-.63}>
      <planeGeometry args={[50, 50]} />
      <shadowMaterial color="#49312a" opacity={.18} />
    </mesh>
    <group scale={scale}>
      <group ref={cardRig} rotation={[.055,-.04,-.048]}>
        <group ref={card} position={[0,-.10,.006]}>
          <mesh castShadow geometry={model.card} material={model.ivory} />
          <group position-z={cardDepth + cardBevel + .002}>
            {[-1, 1].map(side => <group key={side}>
              <mesh position-y={side * foilHeight / 2} material={model.foil}>
                <planeGeometry args={[foilWidth, .008]} />
              </mesh>
              <mesh position-x={side * foilWidth / 2} material={model.foil}>
                <planeGeometry args={[.008, foilHeight + .008]} />
              </mesh>
            </group>)}
          </group>
        </group>
      </group>
      <group ref={assembly} rotation={[.055,-.04,-.048]}>
        <mesh castShadow geometry={model.backing} material={model.envelope} position-z={-.095} />
        <mesh geometry={model.left} material={model.side} position-z={.151} />
        <mesh geometry={model.right} material={model.side} position-z={.155} />
        <mesh geometry={model.left} material={model.laceWings} position-z={.153} />
        <mesh geometry={model.right} material={model.laceWings} position-z={.157} />
        <mesh geometry={model.pocket} material={model.lower} position-z={.19} />
        <group ref={folding} position={[0,hingeY,hingeZ]}>
          <mesh geometry={model.crease} material={model.flap} />
          <mesh castShadow geometry={model.fold} material={model.flap} position-z={foldDepth} />
          <mesh geometry={model.fold} material={model.laceFlap} position-z={foldDepth + .002} />
        </group>
        <group ref={seal} position={[.01,-.28,.344]} rotation={[.025,-.042,.12]}>
          <mesh castShadow geometry={model.wax} material={model.gold} />
          <mesh position-z={.027} material={model.stamp}><torusGeometry args={[.322,.009,10,100]} /></mesh>
          <mesh position-z={.024} material={model.stamp}><torusGeometry args={[.291,.005,8,100]} /></mesh>
          {model.monogram.map((geometry, index) => <mesh key={index} geometry={geometry} material={model.stamp} />)}
        </group>
      </group>
    </group>
  </>
}
