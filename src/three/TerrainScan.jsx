import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, EXTENT } from './terrain'
import { store, clamp } from '../lib/store'

const SEG = 280
const STEM = 2.2 // pin stem height in world units

/* ------------------------------------------------------------------ mesh */

function buildTerrain() {
  const { x0, x1, z0, z1 } = EXTENT
  const n = SEG + 1
  const H = new Float32Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / SEG
      const z = z0 + ((z1 - z0) * j) / SEG
      H[j * n + i] = heightAt(x, z)
    }

  // Drainage network: D8 flow accumulation — every cell sends its water to the
  // steepest downhill neighbour; cells collecting lots of water become channels.
  const N = n * n
  const order = new Uint32Array(N)
  for (let k = 0; k < N; k++) order[k] = k
  order.sort((a, b) => H[b] - H[a])
  const acc = new Float32Array(N).fill(1)
  for (let o = 0; o < N; o++) {
    const k = order[o]
    const i = k % n
    const j = (k / n) | 0
    let best = -1
    let drop = 0
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue
        const ii = i + di
        const jj = j + dj
        if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue
        const kk = jj * n + ii
        const dd = (H[k] - H[kk]) / (di && dj ? 1.414 : 1)
        if (dd > drop) {
          drop = dd
          best = kk
        }
      }
    if (best >= 0) acc[best] += acc[k]
  }
  // log-scale, then a small blur so channels read as soft glowing bands
  const raw = new Float32Array(N)
  for (let k = 0; k < N; k++) raw[k] = clamp((Math.log(acc[k]) - 3.1) / 2.4, 0, 1.6)
  const ch = new Float32Array(N)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let s = 0
      let w = 0
      for (let dj = -2; dj <= 2; dj++)
        for (let di = -2; di <= 2; di++) {
          const ii = Math.min(n - 1, Math.max(0, i + di))
          const jj = Math.min(n - 1, Math.max(0, j + dj))
          const wt = 1 / (1 + di * di + dj * dj)
          s += raw[jj * n + ii] * wt
          w += wt
        }
      ch[j * n + i] = Math.max(raw[j * n + i] * 0.9, (s / w) * 1.35)
    }

  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, SEG, SEG)
  geo.rotateX(-Math.PI / 2)
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
  const pos = geo.attributes.position
  // PlaneGeometry rows run from -z..+z after rotation? verify by recomputing per vertex
  const chAttr = new Float32Array(pos.count)
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k)
    const z = pos.getZ(k)
    const i = Math.round(((x - x0) / (x1 - x0)) * SEG)
    const j = Math.round(((z - z0) / (z1 - z0)) * SEG)
    pos.setY(k, H[j * n + i])
    chAttr[k] = ch[j * n + i]
  }
  geo.setAttribute('aCh', new THREE.BufferAttribute(chAttr, 1))
  geo.computeVertexNormals()
  return geo
}

function terrainMaterial(points) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLight: { value: new THREE.Vector3(-0.55, 0.75, 0.45).normalize() },
      // raw sRGB values (ShaderMaterial output is not colour-managed)
      uFog: { value: new THREE.Vector3(0.866, 0.898, 0.91) },
      uSpots: { value: points.map((p) => new THREE.Vector3(p.x, 0, p.z)) },
      uActive: { value: -1 },
      uReveal: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aCh;
      varying vec3 vPos; varying vec3 vN; varying float vCh; varying float vDepth;
      void main(){
        vPos = position; vN = normal; vCh = aCh;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uLight; uniform vec3 uFog;
      uniform vec3 uSpots[3]; uniform float uActive; uniform float uReveal;
      varying vec3 vPos; varying vec3 vN; varying float vCh; varying float vDepth;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

      void main(){
        vec3 n = normalize(vN);
        float diff = clamp(dot(n, uLight), 0.0, 1.0);
        float sky = n.y * 0.5 + 0.5;
        float slope = 1.0 - n.y;

        // shaded snow-white relief
        vec3 col = vec3(0.95, 0.955, 0.965) * (0.3 + 0.62 * diff + 0.16 * sky);
        col -= slope * slope * 0.14;

        // cyan drainage glow with a slow shimmer + bright core
        float shimmer = 0.85 + 0.15 * sin(uTime * 1.6 + vPos.x * 1.7 + vPos.z * 1.1);
        float ch = clamp(vCh, 0.0, 1.6);
        col = mix(col, vec3(0.6, 0.89, 1.0), clamp(ch * 0.85, 0.0, 0.9) * shimmer);
        col += vec3(0.85, 0.97, 1.0) * smoothstep(0.85, 1.5, ch) * 0.45;

        // glowing contour lines (slightly wobbly, like extracted isolines)
        float hv = vPos.y * 0.95 + sin(vPos.x * 2.7) * 0.05 + sin(vPos.z * 3.3 + vPos.x) * 0.04;
        float fw = fwidth(hv);
        float dl = abs(fract(hv - 0.5) - 0.5);
        float core = 1.0 - smoothstep(fw * 0.5, fw * 1.3, dl);
        float halo = 1.0 - smoothstep(fw * 1.0, fw * 4.0, dl);
        col = mix(col, vec3(1.0), core * 0.95);
        col += vec3(0.55, 0.85, 1.0) * halo * 0.14;

        // LiDAR dot field around hotspots (stronger around the active one)
        vec2 uv = mix(vPos.xz, vec2(vPos.x, vPos.y), abs(n.z) * 0.7) * 7.0;
        vec2 cell = fract(uv) - 0.5;
        float dotm = 1.0 - smoothstep(0.07, 0.13, length(cell));
        float mask = 0.0;
        for (int i = 0; i < 3; i++) {
          float dd = length(vPos.xz - uSpots[i].xz);
          float r = (float(i) == uActive) ? 3.4 : 2.3;
          float k = 1.0 - smoothstep(r * 0.55, r, dd);
          mask = max(mask, k * ((float(i) == uActive) ? 1.0 : 0.55));
        }
        // faint scattered dots everywhere
        mask = max(mask, step(0.82, hash(floor(uv))) * 0.35);
        col = mix(col, vec3(0.9, 0.98, 1.0), dotm * mask * 0.75);

        // scan reveal sweeping from the front
        float sweep = (1.0 - uReveal) * 25.0;
        float rev = smoothstep(sweep - 3.0, sweep, 8.0 - vPos.z);
        col = mix(col, uFog, rev);

        // aerial perspective
        float fog = smoothstep(24.0, 44.0, vDepth);
        col = mix(col, uFog, fog * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
}

/* ------------------------------------------------------------------ scene */

function Scene({ points, active, wrapRef, pinRefs, stemRefs, shown }) {
  const geo = useMemo(buildTerrain, [])
  const mat = useMemo(() => terrainMaterial(points), [points])
  const { camera, size } = useThree()

  const anchors = useMemo(
    () =>
      points.map((p) => {
        const y = heightAt(p.x, p.z)
        return { base: new THREE.Vector3(p.x, y, p.z), top: new THREE.Vector3(p.x, y + STEM, p.z) }
      }),
    [points]
  )

  const mouse = useRef({ tx: 0, ty: 0, x: 0, y: 0 })
  useEffect(() => {
    const onMove = (e) => {
      const r = wrapRef.current?.getBoundingClientRect()
      if (!r) return
      mouse.current.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.2, 1.2)
      mouse.current.ty = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1.2, 1.2)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [wrapRef])

  const cam = useRef({ pos: new THREE.Vector3(0, 6, 17), look: new THREE.Vector3(0.4, 3, -2) })
  const tmpPos = useMemo(() => new THREE.Vector3(), [])
  const tmpLook = useMemo(() => new THREE.Vector3(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const v2 = useMemo(() => new THREE.Vector3(), [])
  const grow = useRef(points.map(() => 0))
  const reveal = useRef(0)

  useFrame((state, dt) => {
    const sdt = Math.min(dt, 1 / 30)
    const t = state.clock.elapsedTime
    mat.uniforms.uTime.value = t
    mat.uniforms.uActive.value = active ?? -1

    // scroll progress through the section → gentle dolly
    const L = store.layout.software
    const p = L ? clamp((store.y - (L.top + L.h * 0.15)) / (L.h * 0.85)) : 0

    const m = mouse.current
    const km = 1 - Math.exp(-sdt * 2.5)
    m.x += (m.tx - m.x) * km
    m.y += (m.ty - m.y) * km

    if (active == null) {
      tmpPos.set(m.x * 1.4, 6.6 - p * 1.0 + m.y * 0.6, 16.5 - p * 2)
      tmpLook.set(0.5 + m.x * 0.45, 4.6 + m.y * 0.25, -3)
    } else {
      // fly to the hotspot; keep it left of centre so the side panel doesn't cover it
      const a = anchors[active].base
      tmpPos.set(a.x + 4 + m.x * 0.7, a.y + 4.2 + m.y * 0.5, a.z + 10.5)
      tmpLook.set(a.x + 3.2, a.y + 0.8, a.z)
    }
    const kc = 1 - Math.exp(-sdt * 2.2)
    cam.current.pos.lerp(tmpPos, kc)
    cam.current.look.lerp(tmpLook, kc)
    camera.position.copy(cam.current.pos)
    camera.lookAt(cam.current.look)

    // sweep-in reveal when first shown
    // linear 1.4 s sweep once the section is in view
    reveal.current = clamp(reveal.current + (shown ? sdt / 1.4 : 0))
    mat.uniforms.uReveal.value = 1 - reveal.current

    // pins: grow stems one after another, then position DOM
    anchors.forEach((an, i) => {
      const target = shown ? 1 : 0
      const delay = shown ? clamp(reveal.current * 3 - i * 0.35) : 1
      grow.current[i] += (target * delay - grow.current[i]) * (1 - Math.exp(-sdt * 5))
      const gr = grow.current[i]

      v.copy(an.base).project(camera)
      v2.copy(an.base).lerp(an.top, gr).project(camera)
      const bx = (v.x * 0.5 + 0.5) * size.width
      const by = (-v.y * 0.5 + 0.5) * size.height
      const tx = (v2.x * 0.5 + 0.5) * size.width
      const ty = (-v2.y * 0.5 + 0.5) * size.height
      const behind = v.z > 1 || v2.z > 1

      const stem = stemRefs.current[i]
      if (stem) {
        stem.setAttribute('x1', bx)
        stem.setAttribute('y1', by)
        stem.setAttribute('x2', tx)
        stem.setAttribute('y2', ty)
        stem.style.opacity = behind ? 0 : gr
      }
      const pin = pinRefs.current[i]
      if (pin) {
        pin.style.transform = `translate3d(${tx}px, ${ty}px, 0)`
        pin.style.setProperty('--grow', gr > 0.92 && !behind ? 1 : 0)
      }
    })
  })

  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}

export default function TerrainScan(props) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 34, near: 0.1, far: 80, position: [0, 6, 17] }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => gl.setClearColor('#dde5e8', 0)}
    >
      <Scene {...props} />
    </Canvas>
  )
}
