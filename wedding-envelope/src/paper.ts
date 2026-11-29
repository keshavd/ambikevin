import * as THREE from 'three'

const paperTilesPerUnit = .34

type Point = [number, number]

export function sheet(points: Point[], depth: number, bevel: number) {
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y))
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, steps: 1,
  })
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * paperTilesPerUnit, uv.getY(i) * paperTilesPerUnit)
  }
  geometry.setAttribute('uv1', uv)
  return geometry
}

export const flapWidthAt = (t: number) => 2.59 * (1 - t) ** .73 + .034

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
      const width = flapWidthAt(t)
      for (let col = 0; col <= cols; col++) {
        const across = col / cols * 2 - 1
        positions.push(across * width, -1.96 * t + .04 * t ** 8 * across ** 2, side * -.019)
        uvs.push(across * width * paperTilesPerUnit, -1.96 * t * paperTilesPerUnit)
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
  const uv = new THREE.Float32BufferAttribute(uvs, 2)
  geometry.setAttribute('uv', uv)
  geometry.setAttribute('uv1', uv)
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
