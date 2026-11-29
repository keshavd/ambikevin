import * as THREE from 'three'

export function laceUV(geometry: THREE.BufferGeometry, originY = 0) {
  const position = geometry.attributes.position
  geometry.computeBoundingBox()
  const front = geometry.boundingBox!.max.z
  const uv = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    uv[i * 3] = (position.getX(i) + 2.67) / 5.34
    uv[i * 3 + 1] = (position.getY(i) + originY + 1.68) / 3.36
    uv[i * 3 + 2] = position.getZ(i) >= front - .0001 ? 1 : 0
  }
  geometry.setAttribute('laceUV', new THREE.BufferAttribute(uv, 3))
  return geometry
}

// The atlas packs cotton luminance, tangent-space normal X/Y, and thread coverage.
export function embroider(material: THREE.MeshStandardMaterial, atlas: THREE.Texture) {
  material.customProgramCacheKey = () => 'embroidered-paper'
  material.onBeforeCompile = shader => {
    shader.uniforms.laceAtlas = { value: atlas }
    shader.uniforms.laceIvory = { value: new THREE.Color('#fff2da') }
    shader.vertexShader = shader.vertexShader
      .replace('#include <uv_pars_vertex>', `
        #include <uv_pars_vertex>
        attribute vec3 laceUV;
        varying vec3 vLaceUV;
      `)
      .replace('#include <uv_vertex>', `
        #include <uv_vertex>
        vLaceUV = laceUV;
      `)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <uv_pars_fragment>', `
        #include <uv_pars_fragment>
        varying vec3 vLaceUV;
        uniform sampler2D laceAtlas;
        uniform vec3 laceIvory;
      `)
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        vec4 lace = texture2D(laceAtlas, vLaceUV.xy);
        float coverage = lace.a * vLaceUV.z;
        float threadShadow = texture2D(laceAtlas, vLaceUV.xy + vec2(-.0017, .0030)).a;
        threadShadow += texture2D(laceAtlas, vLaceUV.xy + vec2(-.0036, .0054)).a * .55;
        diffuseColor.rgb *= 1.0 - .21 * threadShadow * vLaceUV.z * (1.0 - coverage);
        diffuseColor.rgb = mix(diffuseColor.rgb, laceIvory * mix(.26, 1.11, pow(lace.r, 1.55)), coverage);
      `)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .94, coverage);
      `)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 threadNormalXY = lace.gb * 2.0 - 1.0;
        float threadNormalZ = sqrt(max(1.0 - dot(threadNormalXY, threadNormalXY), .01));
        mat3 threadFrame = getTangentFrame(-vViewPosition, nonPerturbedNormal, vLaceUV.xy);
        vec3 threadNormal = normalize(threadFrame * vec3(threadNormalXY, threadNormalZ));
        normal = normalize(mix(normal, threadNormal, coverage));
      `)
  }
  return material
}
