import * as THREE from 'three'
import { flapWidthAt } from './paper'

const halfWidth = 2.67
const top = 1.68
const height = 3.36
const density = 280

export function laceUV(geometry: THREE.BufferGeometry, originY = 0) {
  const position = geometry.attributes.position
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = (position.getX(i) + halfWidth) / (2 * halfWidth)
    uv[i * 2 + 1] = 1 - (top - originY - position.getY(i)) / height
  }
  geometry.setAttribute('uv2', new THREE.BufferAttribute(uv, 2))
  return geometry
}

export function laceTexture(flapped: boolean, hingeY: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(halfWidth * 2 * density)
  canvas.height = Math.round(height * density)
  const ctx = canvas.getContext('2d')!
  ctx.scale(canvas.width / (2 * halfWidth), canvas.height / height)
  ctx.translate(halfWidth, 0)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  function thread(path: Path2D, width: number, fine = false) {
    if (!fine) {
      ctx.save()
      ctx.translate(.012, .019)
      ctx.strokeStyle = '#8d785ab3'
      ctx.lineWidth = width + .013
      ctx.stroke(path)
      ctx.restore()
    }
    ctx.strokeStyle = fine ? '#e6d6b9' : '#fff4dc'
    ctx.lineWidth = width
    ctx.stroke(path)
    if (!fine) {
      ctx.strokeStyle = '#d8c5a4'
      ctx.lineWidth = width * .22
      ctx.setLineDash([.007, .010])
      ctx.stroke(path)
      ctx.setLineDash([])
    }
  }

  function flower(x: number, y: number, radius: number, petals: number, angle: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)

    const ring = new Path2D()
    ring.arc(0, 0, radius * .22, 0, Math.PI * 2)
    ring.moveTo(radius * .15, 0)
    ring.arc(0, 0, radius * .15, 0, Math.PI * 2)
    thread(ring, .022)

    for (let petal = 0; petal < petals; petal++) {
      ctx.rotate(Math.PI * 2 / petals)
      const r = radius
      const outline = new Path2D()
      outline.moveTo(r * .21, 0)
      outline.bezierCurveTo(r * .41, -r * .18, r * .78, -r * .31, r * .94, -r * .16)
      outline.bezierCurveTo(r * 1.09, -r * .051, r * 1.09, r * .057, r * .94, r * .16)
      outline.bezierCurveTo(r * .78, r * .31, r * .41, r * .18, r * .21, 0)
      thread(outline, .025)

      const ribs = new Path2D()
      for (const s of [-1, 0, 1]) {
        ribs.moveTo(r * .25, 0)
        ribs.quadraticCurveTo(r * .58, s * r * .07, r * .99, s * r * .105)
      }
      for (let i = 0; i < 4; i++) {
        const x = r * (.48 + .125 * i)
        ribs.moveTo(x, -r * .131)
        ribs.quadraticCurveTo(x + r * .086, 0, x, r * .131)
      }
      thread(ribs, .010, true)
    }
    ctx.restore()
  }

  function scallops(points: [number, number][], direction: number) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]
      const [nextX, nextY] = points[i]
      const dx = nextX - x
      const dy = nextY - y
      const normalX = -dy * direction
      const normalY = dx * direction
      const loop = new Path2D()
      loop.moveTo(x, y)
      loop.bezierCurveTo(x + dx * .13 + normalX * .72, y + dy * .13 + normalY * .72,
        nextX - dx * .13 + normalX * .72, nextY - dy * .13 + normalY * .72, nextX, nextY)
      loop.quadraticCurveTo((x + nextX) / 2, (y + nextY) / 2, x, y)
      thread(loop, .023)
    }
  }

  function meshwork(x: number, y: number, width: number, tall: number, rotate: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rotate)
    const area = new Path2D()
    area.ellipse(0, 0, width, tall, 0, 0, Math.PI * 2)
    ctx.clip(area)
    const net = new Path2D()
    for (let i = -12; i <= 12; i++) {
      const shift = i * .115
      net.moveTo(shift - tall, -tall)
      net.lineTo(shift + tall, tall)
      net.moveTo(shift + tall, -tall)
      net.lineTo(shift - tall, tall)
    }
    thread(net, .010, true)
    ctx.restore()
  }

  for (const side of [-1, 1]) {
    ctx.save()
    ctx.scale(-side, 1)
    if (flapped) {
      const edgePoints: [number, number][] = Array.from({ length: 21 }, (_, i) => {
        const t = .016 + .82 * i / 20
        return [-flapWidthAt(t) + .079, top - hingeY + 1.96 * t]
      })
      scallops(edgePoints, -1)
      for (const [t, radius, petals] of [[.10,.51,7],[.35,.55,8],[.60,.46,7],[.81,.31,6]]) {
        const x = -flapWidthAt(t) + radius * .66
        const y = top - hingeY + t * 1.96 - radius * .30
        meshwork(x - .07, y + .085, radius * .97, radius * .62, -.50)
        flower(x, y, radius, petals, t * 2 - .52)
      }
    } else {
      meshwork(-1.97, 1.29, 1.21, 1.79, -.45)
      scallops(Array.from({ length: 15 }, (_, i) => [-2.54, .10 + i * .188]), -1)
      for (const [x, y, radius, petals, angle] of [
        [-2.39,.84,.48,7,-.4],[-2.21,1.57,.67,8,.36],[-1.65,1.22,.49,7,.21],
        [-1.37,1.76,.48,8,.59],[-2.47,2.29,.51,7,-.2],[-.89,2.11,.36,6,.44],
        [-2.48,2.88,.39,7,.36],
      ]) flower(x, y, radius, petals, angle)
    }
    ctx.restore()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.channel = 2
  texture.anisotropy = 8
  return texture
}
