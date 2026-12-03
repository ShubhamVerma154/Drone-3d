import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { store } from '../lib/store'

/*
 * Procedural folding quadcopter (front = +Z).
 * Swap this component for a GLB (useGLTF) if you have a licensed model — the
 * Stage only needs a component that reads `pose.current.fold` / `.scan`.
 */

function lidarTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const grd = g.createLinearGradient(0, 0, 0, 256)
  grd.addColorStop(0, '#1a2126')
  grd.addColorStop(1, '#0c1013')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 9; j++) {
      g.beginPath()
      g.arc(28 + i * 20, 36 + j * 23, 4.6, 0, Math.PI * 2)
      g.fillStyle = `rgba(190,215,225,${0.45 + ((i * 7 + j * 13) % 10) / 20})`
      g.fill()
    }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

// front arms swing back along the fuselage, rear arms swing forward underneath
const FRONT_OPEN = -0.4
const FRONT_FOLD = Math.PI / 2 - 0.1
const REAR_OPEN = 0.4
const REAR_FOLD = -Math.PI / 2 + 0.1

function Prop({ mats, propRef, discRef }) {
  return (
    <group position={[0, 0.1, 0]}>
      <group ref={propRef}>
        <mesh material={mats.dark}>
          <cylinderGeometry args={[0.035, 0.035, 0.035, 16]} />
        </mesh>
        {[0, Math.PI].map((r) => (
          <mesh key={r} rotation={[0.08, r, 0]} position={[Math.cos(r) * 0.23, 0, -Math.sin(r) * 0.23]} material={mats.blade}>
            <boxGeometry args={[0.44, 0.008, 0.055]} />
          </mesh>
        ))}
      </group>
      <mesh ref={discRef} rotation-x={-Math.PI / 2} material={mats.disc}>
        <ringGeometry args={[0.06, 0.47, 48]} />
      </mesh>
    </group>
  )
}

/*
 * Wide, flat arm that tapers from the hinge to the motor, with soft rounded
 * edges — a rounded-rect cross-section extruded along +X, then tapered.
 */
function useArmGeometry(len, rootH, rootW, tipH, tipW) {
  return useMemo(() => {
    const r = Math.min(rootH, rootW) * 0.42
    const w = rootW / 2
    const h = rootH / 2
    const s = new THREE.Shape()
    s.moveTo(-w + r, -h)
    s.lineTo(w - r, -h)
    s.quadraticCurveTo(w, -h, w, -h + r)
    s.lineTo(w, h - r)
    s.quadraticCurveTo(w, h, w - r, h)
    s.lineTo(-w + r, h)
    s.quadraticCurveTo(-w, h, -w, h - r)
    s.lineTo(-w, -h + r)
    s.quadraticCurveTo(-w, -h, -w + r, -h)
    const g = new THREE.ExtrudeGeometry(s, { depth: len, steps: 24, bevelEnabled: false, curveSegments: 6 })
    // shape lies in XY (x = arm width, y = height), extruded along +Z → remap to arm space
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const cw = p.getX(i)
      const ch = p.getY(i)
      const along = p.getZ(i)
      const t = along / len
      const ky = THREE.MathUtils.lerp(1, tipH / rootH, t)
      const kz = THREE.MathUtils.lerp(1, tipW / rootW, t)
      // slight upward sweep toward the motor, flatter underside like a moulded arm
      p.setXYZ(i, along, ch * ky + t * 0.02, cw * kz)
    }
    g.computeVertexNormals()
    return g
  }, [len, rootH, rootW, tipH, tipW])
}

function Band({ x, h, w, t = 0.014, material }) {
  // thin ring wrapped around the arm at position x
  return (
    <RoundedBox args={[t, h, w]} radius={Math.min(h, w) * 0.4} smoothness={3} position={[x, 0, 0]} material={material} />
  )
}

function Arm({ mats, side, front, pivotRef, propRef, discRef }) {
  const pos = front ? [0.25, 0.06, 0.42] : [0.23, -0.06, -0.4]
  const len = front ? 0.9 : 0.84
  const rootH = front ? 0.18 : 0.14
  const rootW = front ? 0.17 : 0.14
  const tipH = 0.11
  const tipW = 0.11
  const geo = useArmGeometry(len, rootH, rootW, tipH, tipW)
  const at = (t) => THREE.MathUtils.lerp(rootH, tipH, t) // height at fraction t
  const wt = (t) => THREE.MathUtils.lerp(rootW, tipW, t)

  return (
    <group scale={[side, 1, 1]}>
      <group ref={pivotRef} position={pos}>
        {/* hinge knuckle */}
        <mesh material={mats.shell2} position={[0.015, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.075, rootH + 0.01, 24]} />
        </mesh>
        <mesh geometry={geo} material={mats.shell} />
        {/* dark hinge / status-light window near the root */}
        <Band x={0.11} h={at(0.12) + 0.006} w={wt(0.12) + 0.006} t={0.04} material={mats.dark} />
        {/* panel seam line */}
        <Band x={len * 0.58} h={at(0.58) + 0.004} w={wt(0.58) + 0.004} t={0.006} material={mats.seam} />

        <group position={[len, 0.02, 0]}>
          {/* motor pod rising from the arm end */}
          <mesh material={mats.shell} position={[0, -0.005, 0]}>
            <cylinderGeometry args={[0.078, 0.085, 0.13, 32]} />
          </mesh>
          {/* silver motor bell */}
          <mesh material={mats.metal} position={[0, 0.095, 0]}>
            <cylinderGeometry args={[0.07, 0.074, 0.065, 32]} />
          </mesh>
          <mesh material={mats.dark} position={[0, 0.093, 0]}>
            <cylinderGeometry args={[0.0745, 0.0745, 0.012, 32]} />
          </mesh>
          <mesh material={mats.dark} position={[0, 0.135, 0]}>
            <cylinderGeometry args={[0.058, 0.066, 0.018, 28]} />
          </mesh>

          {front ? (
            /* long round landing leg with rubber foot */
            <group position={[0, -0.06, 0]} rotation={[0.03, 0, 0.035]}>
              <mesh material={mats.shell} position={[0, -0.02, 0]}>
                <cylinderGeometry args={[0.062, 0.078, 0.06, 28]} />
              </mesh>
              <mesh material={mats.shell} position={[0, -0.34, 0]}>
                <cylinderGeometry args={[0.046, 0.04, 0.6, 24]} />
              </mesh>
              <mesh material={mats.seam} position={[0, -0.6, 0]}>
                <cylinderGeometry args={[0.041, 0.041, 0.008, 24]} />
              </mesh>
              <mesh material={mats.dark} position={[0, -0.64, 0]}>
                <cylinderGeometry args={[0.04, 0.034, 0.05, 24]} />
              </mesh>
              <mesh material={mats.dark} position={[0, -0.665, 0]} scale={[1, 0.55, 1]}>
                <sphereGeometry args={[0.034, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
              </mesh>
            </group>
          ) : (
            <mesh material={mats.shell} position={[0, -0.1, 0]}>
              <cylinderGeometry args={[0.07, 0.05, 0.1, 24]} />
            </mesh>
          )}
          <group position={[0, 0.05, 0]}>
            <Prop mats={mats} propRef={propRef} discRef={discRef} />
          </group>
        </group>
      </group>
    </group>
  )
}

export default function Drone({ pose }) {
  const pivots = useRef([])
  const props = useRef([])
  const discs = useRef([])
  const cone = useRef()
  const gimbal = useRef()
  const gimbalPan = useRef()
  const gimbalState = useRef({ yaw: 0, pitch: 0.12, vy: 0, vp: 0 })
  const led = useRef()

  const mats = useMemo(() => {
    const lidar = lidarTexture()
    return {
      shell: new THREE.MeshPhysicalMaterial({ color: '#d3d8da', roughness: 0.48, metalness: 0.08, clearcoat: 0.45, clearcoatRoughness: 0.3 }),
      shell2: new THREE.MeshPhysicalMaterial({ color: '#c4cacc', roughness: 0.55, metalness: 0.08, clearcoat: 0.25 }),
      mint: new THREE.MeshPhysicalMaterial({ color: '#b5d3d0', roughness: 0.45, metalness: 0.1, clearcoat: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: '#20272b', roughness: 0.55, metalness: 0.3 }),
      metal: new THREE.MeshStandardMaterial({ color: '#b8c0c3', roughness: 0.22, metalness: 0.95 }),
      seam: new THREE.MeshStandardMaterial({ color: '#9ea7ab', roughness: 0.6, metalness: 0.1 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#0d1417', roughness: 0.08, metalness: 0.2, clearcoat: 1 }),
      blade: new THREE.MeshStandardMaterial({ color: '#cfd5d7', roughness: 0.4, transparent: true, opacity: 1 }),
      disc: new THREE.MeshBasicMaterial({ color: '#c8d0d3', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }),
      lidar: new THREE.MeshStandardMaterial({ map: lidar, roughness: 0.25, metalness: 0.3, emissive: '#7fa6b5', emissiveMap: lidar, emissiveIntensity: 0.25 }),
      led: new THREE.MeshBasicMaterial({ color: '#ff5a4f', toneMapped: false }),
      cone: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity; uniform float uTime; varying vec2 vUv;
          void main(){
            float a = pow(vUv.y, 1.6);
            float lines = 0.75 + 0.25 * sin(vUv.y * 60.0 - uTime * 8.0);
            gl_FragColor = vec4(vec3(0.24,0.52,1.0), a * lines * uOpacity * 0.55);
          }`,
      }),
    }
  }, [])

  useFrame((state, dt) => {
    const p = pose.current
    const f = p.fold
    const fa = THREE.MathUtils.lerp(FRONT_OPEN, FRONT_FOLD, f)
    const ra = THREE.MathUtils.lerp(REAR_OPEN, REAR_FOLD, f)
    pivots.current.forEach((pv, i) => {
      if (!pv) return
      const isFront = i < 2
      pv.rotation.y = isFront ? fa : ra
      // rear arms tuck slightly downward as they fold
      pv.rotation.z = isFront ? 0 : -0.12 * f
    })

    const spinning = 1 - THREE.MathUtils.smoothstep(f, 0.02, 0.25)
    const speed = (36 + Math.min(Math.abs(store.vel) * 2, 30)) * spinning
    props.current.forEach((pr, i) => {
      if (!pr) return
      if (spinning > 0.01) pr.rotation.y += (i % 2 ? 1 : -1) * speed * dt
      else pr.rotation.y = THREE.MathUtils.damp(pr.rotation.y % Math.PI, 0, 8, dt)
    })
    mats.disc.opacity = 0.13 * spinning
    mats.blade.opacity = THREE.MathUtils.lerp(1, 0.28, spinning)

    mats.cone.uniforms.uOpacity.value = p.scan
    mats.cone.uniforms.uTime.value = state.clock.elapsedTime
    if (cone.current) cone.current.visible = p.scan > 0.01
    // Gimbal: stabilised head that tracks the cursor on its own (more than the body),
    // with a slightly slower, springy follow so it visibly "catches up".
    const free = 1 - Math.max(p.scan, p.fold) // locked straight ahead while scanning / folded
    const tYaw = (p.mx || 0) * 0.85 * free
    const tPitch = 0.12 + p.scan * 0.35 + p.fold * 0.2 - (p.my || 0) * 0.45 * free
    const g = gimbalState.current
    const stiff = 26, damp = 7
    const sdt = Math.min(dt, 1 / 30) // keep the spring stable after tab switches
    g.vy += ((tYaw - g.yaw) * stiff - g.vy * damp) * sdt
    g.vp += ((tPitch - g.pitch) * stiff - g.vp * damp) * sdt
    g.yaw += g.vy * sdt
    g.pitch += g.vp * sdt
    if (gimbalPan.current) gimbalPan.current.rotation.y = g.yaw
    if (gimbal.current) gimbal.current.rotation.x = g.pitch
    if (led.current) led.current.visible = Math.sin(state.clock.elapsedTime * 5) > 0.6
  })

  const setArr = (arr, i) => (el) => (arr.current[i] = el)

  return (
    <group>
      {/* fuselage */}
      <RoundedBox args={[0.6, 0.3, 1.32]} radius={0.13} smoothness={5} material={mats.shell} />
      <RoundedBox args={[0.5, 0.12, 0.92]} radius={0.05} smoothness={3} position={[0, 0.16, -0.12]} material={mats.shell2} />
      <mesh position={[0, 0.215, 0.1]} material={mats.dark}>
        <boxGeometry args={[0.16, 0.012, 0.18]} />
      </mesh>
      <mesh position={[0, 0.03, 0.6]} scale={[0.29, 0.14, 0.16]} material={mats.shell}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      {/* mint underside strip */}
      <RoundedBox args={[0.48, 0.05, 1.05]} radius={0.02} position={[0, -0.155, -0.04]} material={mats.mint} />
      {/* rear plate + led */}
      <mesh position={[0, 0.0, -0.665]} material={mats.dark}>
        <boxGeometry args={[0.3, 0.1, 0.01]} />
      </mesh>
      <mesh ref={led} position={[0, -0.02, -0.672]} material={mats.led}>
        <circleGeometry args={[0.02, 12]} />
      </mesh>
      {/* forward vision sensors */}
      {[-0.13, 0.13].map((x) => (
        <group key={x} position={[x, 0.05, 0.69]}>
          <mesh rotation-x={Math.PI / 2} material={mats.dark}>
            <cylinderGeometry args={[0.05, 0.05, 0.05, 24]} />
          </mesh>
          <mesh position={[0, 0, 0.026]} material={mats.glass}>
            <circleGeometry args={[0.034, 24]} />
          </mesh>
        </group>
      ))}

      {/* gimbal + LiDAR head */}
      <group position={[0, -0.17, 0.6]}>
        {/* damper plate */}
        <mesh position={[0, 0.03, -0.04]} material={mats.dark}>
          <boxGeometry args={[0.16, 0.03, 0.14]} />
        </mesh>
        {/* pan joint (yaw) */}
        <group ref={gimbalPan} position={[0, 0, -0.02]}>
          <mesh position={[0, -0.02, 0]} material={mats.shell}>
            <cylinderGeometry args={[0.05, 0.055, 0.05, 24]} />
          </mesh>
          {/* L-shaped yoke down the left side to the tilt motor */}
          <RoundedBox args={[0.2, 0.04, 0.07]} radius={0.015} position={[-0.09, -0.05, 0.02]} material={mats.shell} />
          <RoundedBox args={[0.045, 0.16, 0.07]} radius={0.015} position={[-0.2, -0.12, 0.02]} material={mats.shell} />
          <group position={[-0.2, -0.18, 0.04]} rotation-z={Math.PI / 2}>
            <mesh material={mats.shell}>
              <cylinderGeometry args={[0.075, 0.075, 0.06, 28]} />
            </mesh>
            <mesh position={[0, 0.032, 0]} material={mats.metal}>
              <cylinderGeometry args={[0.055, 0.055, 0.008, 28]} />
            </mesh>
          </group>
          {/* tilt joint (pitch) carrying the LiDAR head */}
          <group ref={gimbal} position={[0.02, -0.18, 0.04]}>
            <RoundedBox args={[0.3, 0.25, 0.24]} radius={0.05} smoothness={4} material={mats.shell} />
            {/* slightly recessed, angled sensor face */}
            <RoundedBox args={[0.27, 0.22, 0.03]} radius={0.02} position={[0, -0.005, 0.118]} material={mats.dark} />
            <mesh position={[0, -0.005, 0.135]} material={mats.lidar}>
              <planeGeometry args={[0.23, 0.18]} />
            </mesh>
            {/* small RGB lens on the side */}
            <group position={[0.16, 0.03, 0.06]} rotation-z={Math.PI / 2}>
              <mesh material={mats.shell}>
                <cylinderGeometry args={[0.045, 0.045, 0.04, 20]} />
              </mesh>
            </group>
            <mesh position={[0.1, 0.075, 0.125]} material={mats.glass}>
              <circleGeometry args={[0.022, 20]} />
            </mesh>
          {/* scan beam: apex at the lens, fanning down/forward */}
          <group rotation-x={-0.75}>
            <mesh ref={cone} position={[0, -1.35, 0]} material={mats.cone}>
              <coneGeometry args={[1.1, 2.7, 48, 1, true]} />
            </mesh>
          </group>
          </group>
        </group>
      </group>

      {/* arms: 0,1 front (R,L) · 2,3 rear (R,L) */}
      <Arm mats={mats} side={1} front pivotRef={setArr(pivots, 0)} propRef={setArr(props, 0)} discRef={setArr(discs, 0)} />
      <Arm mats={mats} side={-1} front pivotRef={setArr(pivots, 1)} propRef={setArr(props, 1)} discRef={setArr(discs, 1)} />
      <Arm mats={mats} side={1} pivotRef={setArr(pivots, 2)} propRef={setArr(props, 2)} discRef={setArr(discs, 2)} />
      <Arm mats={mats} side={-1} pivotRef={setArr(pivots, 3)} propRef={setArr(props, 3)} discRef={setArr(discs, 3)} />
    </group>
  )
}
