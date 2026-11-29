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

export const sprig: [number, number][][] = [
  [[-.070,-.215],[-.045,-.105],[.005,.005],[.053,.105],[.086,.211]],
  [[-.052,-.142],[-.140,-.113],[-.201,-.042],[-.120,-.052],[-.052,-.142]],
  [[-.026,-.067],[.056,-.076],[.168,-.001],[.073,-.009],[-.026,-.067]],
  [[.006,.016],[-.080,.060],[-.124,.144],[-.048,.107],[.006,.016]],
  [[.039,.082],[.115,.081],[.192,.155],[.106,.145],[.039,.082]],
  [[.066,.148],[.042,.209],[.086,.266],[.112,.218],[.066,.148]],
]
