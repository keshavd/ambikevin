import * as THREE from 'three'

export function paperTextures() {
  let seed = 173
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const pixels = context.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const mottling = 7 * Math.sin(x * .088 + y * .076) * Math.cos(y * .12 - x * .061)
      const tone = 170 + 47 * (random() - .5) + mottling
      const offset = (y * size + x) * 4
      pixels.data.set([tone, tone, tone, 255], offset)
    }
  }
  context.putImageData(pixels, 0, 0)
  context.lineWidth = .65
  for (let i = 0; i < 36000; i++) {
    const x = random() * size
    const y = random() * size
    context.strokeStyle = i % 3 ? 'rgba(30,20,24,.12)' : 'rgba(255,250,235,.28)'
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + (random() - .5) * 8, y + (random() - .5) * 5)
    context.stroke()
  }
  const bump = new THREE.CanvasTexture(canvas)
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping
  bump.anisotropy = 8
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = colorCanvas.height = size
  const colorContext = colorCanvas.getContext('2d')!
  colorContext.drawImage(canvas, 0, 0)
  colorContext.fillStyle = '#ffffff9c'
  colorContext.fillRect(0, 0, size, size)
  const color = new THREE.CanvasTexture(colorCanvas)
  color.colorSpace = THREE.SRGBColorSpace
  color.wrapS = color.wrapT = THREE.RepeatWrapping
  color.anisotropy = 8
  return { bump, color }
}

type Point = [number, number]

export function sheet(points: Point[], depth: number, bevel: number) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y))
  shape.closePath()
  return new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, steps: 1,
  })
}

// A ruled sheet with parallel front and back faces and a closed paper edge.
export function flapGeometry() {
  const rows = 32
  const cols = 42
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const stride = cols + 1
  const layer = (rows + 1) * stride
  for (let side = 0; side < 2; side++) {
    for (let row = 0; row <= rows; row++) {
      const t = row / rows
      const width = 2.59 * (1 - t) ** .94 + .034
      for (let col = 0; col <= cols; col++) {
        const across = col / cols * 2 - 1
        positions.push(across * width, -1.96 * t + .04 * t ** 8 * across ** 2, side * -.019)
        uvs.push(across * width * .58, -t * 1.18)
        if (row < rows && col < cols) {
          const a = side * layer + row * stride + col
          const b = a + 1
          const c = a + stride
          const d = c + 1
          indices.push(...(side ? [a,b,c,b,d,c] : [a,c,b,b,c,d]))
        }
      }
    }
  }
  const edge = [
    ...Array.from({length: stride}, (_, i) => i),
    ...Array.from({length: rows}, (_, i) => (i + 1) * stride + cols),
    ...Array.from({length: cols}, (_, i) => rows * stride + cols - i - 1),
    ...Array.from({length: rows - 1}, (_, i) => (rows - i - 1) * stride),
  ]
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % edge.length]
    indices.push(a,b,a+layer,b,b+layer,a+layer)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function flexFlap(geometry: THREE.BufferGeometry, rest: Float32Array, tension: number) {
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = rest[3 * i]
    const y = rest[3 * i + 1]
    const t = -y / 1.96
    position.setXYZ(i, x, y + tension * tension * t ** 3 * .19,
      rest[3 * i + 2] - .089 * t + .088 * Math.sin(Math.PI * t) + tension * t ** 2 * (.42 + x * .11))
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
}
