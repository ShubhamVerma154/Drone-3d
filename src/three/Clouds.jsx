import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

// deterministic pseudo random so the cloud is identical every load
function rng(seed = 7) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

const pointFrag = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  uniform float uOpacity;
  void main(){
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    gl_FragColor = vec4(vColor, vAlpha * uOpacity * smoothstep(0.5, 0.2, r));
  }`

/** Terrain + structures scanned from above. Revealed radially by `reveal`. */
export function TerrainCloud({ pose }) {
  const mat = useRef()
  const geo = useMemo(() => {
    const r = rng(11)
    const pts = []
    const h = (x, z) => 0.18 * Math.sin(x * 0.9) * Math.cos(z * 0.7) + 0.08 * Math.sin(x * 2.3 + z * 1.7)
    // ground
    for (let i = 0; i < 16000; i++) {
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * 5.4
      const x = Math.cos(a) * d
      const z = Math.sin(a) * d
      pts.push(x, h(x, z) + (r() - 0.5) * 0.03, z)
    }
    // a few boxy structures + a pylon line
    const boxes = [
      [-1.6, -1.0, 0.9, 0.6, 0.7],
      [1.8, -0.6, 0.6, 1.1, 0.9],
      [0.6, 1.9, 1.2, 0.4, 0.5],
      [-2.4, 1.6, 0.5, 0.5, 1.2],
    ]
    for (const [cx, cz, w, hh, dd] of boxes) {
      for (let i = 0; i < 900; i++) {
        const f = Math.floor(r() * 5)
        let x = (r() - 0.5) * w,
          y = r() * hh,
          z = (r() - 0.5) * dd
        if (f === 0) y = hh
        else if (f === 1) x = w / 2
        else if (f === 2) x = -w / 2
        else if (f === 3) z = dd / 2
        else z = -dd / 2
        pts.push(cx + x, h(cx, cz) + y, cz + z)
      }
    }
    for (let k = -3; k <= 3; k++) {
      const px = k * 1.2,
        pz = -2.6 + k * 0.15
      for (let i = 0; i < 160; i++) pts.push(px + (r() - 0.5) * 0.05, h(px, pz) + r() * 1.4, pz + (r() - 0.5) * 0.05)
    }
    // vegetation clumps
    for (let c = 0; c < 26; c++) {
      const cx = (r() - 0.5) * 9,
        cz = (r() - 0.5) * 9
      for (let i = 0; i < 70; i++) {
        const a = r() * Math.PI * 2,
          d = r() * 0.25
        pts.push(cx + Math.cos(a) * d, h(cx, cz) + 0.15 + r() * 0.35, cz + Math.sin(a) * d)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    const rand = new Float32Array(pts.length / 3).map(() => r())
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
    return g
  }, [])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uOpacity: { value: 0 }, uReveal: { value: 0 }, uSize: { value: 2.0 }, uDpr: { value: 1 } },
        vertexShader: /* glsl */ `
          uniform float uReveal; uniform float uSize; uniform float uDpr;
          attribute float aRand;
          varying vec3 vColor; varying float vAlpha;
          void main(){
            vec3 p = position;
            float d = length(p.xz);
            float R = uReveal * 6.2;
            float vis = 1.0 - smoothstep(R - 0.5, R, d);
            float edge = (1.0 - smoothstep(0.0, 0.3, abs(d - R))) * step(uReveal, 0.98);
            float fall = 1.0 - smoothstep(3.4, 5.4, d);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * uDpr * (1.0 + edge);
            vec3 base = mix(vec3(0.42,0.49,0.53), vec3(0.18,0.24,0.28), clamp(p.y * 0.9, 0.0, 1.0));
            vColor = mix(base * (0.8 + 0.4 * aRand), vec3(0.25,0.55,1.0), edge);
            vAlpha = clamp(vis * 0.85 + edge, 0.0, 1.0) * fall;
          }`,
        fragmentShader: pointFrag,
      }),
    []
  )

  useFrame((state) => {
    const p = pose.current
    material.uniforms.uOpacity.value = p.cloud
    material.uniforms.uReveal.value = p.reveal
    material.uniforms.uDpr.value = state.viewport.dpr
    if (mat.current) mat.current.visible = p.cloud > 0.01
  })

  return <points ref={mat} geometry={geo} material={material} position={[0, -1.9, 0]} frustumCulled={false} />
}

/** Dense drifting particle field — the "signal" around the drone during Connection. */
export function StreamCloud({ pose }) {
  const ref = useRef()
  const { geo, material } = useMemo(() => {
    const r = rng(23)
    const n = 14000
    const pos = new Float32Array(n * 3)
    const rand = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * 12
      pos[i * 3 + 1] = (r() - 0.5) * 6
      pos[i * 3 + 2] = (r() - 0.5) * 6 - 1
      rand[i] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uDpr: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uDpr;
        attribute float aRand;
        varying vec3 vColor; varying float vAlpha;
        void main(){
          vec3 p = position;
          p.x = mod(p.x + 6.0 + uTime * (0.25 + aRand * 0.6), 12.0) - 6.0;
          p.y += sin(p.x * 0.8 + aRand * 6.28 + uTime) * 0.12;
          // funnel toward the drone body
          float k = exp(-abs(p.x) * 0.35);
          p.yz *= mix(1.0, 0.35, k);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.2 + aRand * 1.6) * uDpr;
          vColor = mix(vec3(0.45,0.5,0.53), vec3(0.2,0.45,0.95), step(0.97, aRand));
          vAlpha = (0.35 + 0.55 * aRand) * (1.0 - smoothstep(4.5, 6.0, abs(p.x)));
        }`,
      fragmentShader: pointFrag,
    })
    return { geo: g, material: m }
  }, [])

  useFrame((state) => {
    const p = pose.current
    material.uniforms.uOpacity.value = p.conn
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uDpr.value = state.viewport.dpr
    if (ref.current) ref.current.visible = p.conn > 0.01
  })

  return <points ref={ref} geometry={geo} material={material} frustumCulled={false} />
}
