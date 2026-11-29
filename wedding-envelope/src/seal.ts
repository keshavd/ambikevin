import * as THREE from 'three'

export function waxGeometry() {
  const segments = 128
  const profile = [
    [.003, -.063], [.33, -.06], [.435, -.045], [.468, -.015],
    [.465, .017], [.425, .054], [.389, .069], [.351, .056],
    [.328, .027], [.301, .020], [.230, .021], [.135, .024], [.003, .025],
  ]
  const vertices: number[] = []
  const indices: number[] = []
  for (const [radius, height] of profile) {
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2
      const edge = (radius / .468) ** 5
      const irregularity = edge * (.016 * Math.sin(5 * angle + .8) + .011 * Math.cos(9 * angle) + .009 * Math.cos(3 * angle))
      const r = radius + irregularity
      vertices.push(r * Math.cos(angle), r * Math.sin(angle) * .966,
        height + edge * (.010 * Math.sin(7 * angle) + .009 * Math.cos(4 * angle)))
    }
  }
  const stride = segments + 1
  for (let row = 0; row < profile.length - 1; row++) {
    for (let i = 0; i < segments; i++) {
      const a = row * stride + i
      indices.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function engravedLine(points: [number, number][], radius: number, height = .04) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, height))),
    24, radius, 7, false,
  )
}

// Interlaced strokes for the A and K inside the seal's stamped rim.
export const monogram: [number, number][][] = [
  [[-.255,-.178],[-.190,-.169],[-.116,-.077],[-.030,.088],[.039,.215],[.036,.062],[.010,-.106],[.036,-.177],[.090,-.164]],
  [[-.174,-.053],[-.106,-.041],[-.041,-.032],[.043,-.028]],
  [[.060,.135],[.143,.204],[.157,.167],[.100,.052],[.069,-.072],[.077,-.184]],
  [[.218,.177],[.186,.074],[.130,.015],[.096,-.006],[.169,-.058],[.205,-.146],[.254,-.167]],
  [[-.214,-.204],[-.129,-.210],[-.039,-.195],[.036,-.182]],
]
