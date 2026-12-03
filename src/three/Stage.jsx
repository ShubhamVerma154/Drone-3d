import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import Drone from './Drone'
import { TerrainCloud, StreamCloud } from './Clouds'
import { direct } from './director'

const BASE_SPAN = 3.25 // drone width in model units (prop tip to prop tip)

function Env() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = tex
    scene.environmentIntensity = 0.6
    return () => {
      tex.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return null
}

function Rig({ wrap }) {
  const outer = useRef() // position + scale + elevation (clouds live here)
  const yaw = useRef()
  const bank = useRef()
  const pose = useRef({ x: 0, y: 0, s: 1, rx: 0.12, ry: 0, rz: 0, fold: 0, scan: 0, cloud: 0, reveal: 0, conn: 0, clip: 'none' })
  const target = useMemo(() => ({}), [])
  const lastClip = useRef('')
  const camera = useThree((s) => s.camera)

  // pointer: raw target (-1..1, y up) and a slow and a fast follower
  const mouse = useRef({ tx: 0, ty: 0, x: 0, y: 0, fx: 0, fy: 0 })
  useEffect(() => {
    const onMove = (e) => {
      mouse.current.tx = (e.clientX / window.innerWidth) * 2 - 1
      mouse.current.ty = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    const onLeave = () => {
      mouse.current.tx = 0
      mouse.current.ty = 0
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  useFrame((state, dt) => {
    const m = mouse.current
    // slow follower = where the drone looks; fast follower drives the "lean" while it catches up
    const ks = 1 - Math.exp(-dt * 2.2)
    const kf = 1 - Math.exp(-dt * 7)
    m.x += (m.tx - m.x) * ks
    m.y += (m.ty - m.y) * ks
    m.fx += (m.tx - m.fx) * kf
    m.fy += (m.ty - m.fy) * kf
    const leanX = m.fx - m.x
    const leanY = m.fy - m.y

    direct(target)
    const p = pose.current
    // position follows scroll directly (Lenis already smooths); the rest is damped
    p.x = target.x
    p.y = target.y
    const k = Math.min(1, dt * 7)
    for (const n of ['s', 'rx', 'ry', 'rz', 'fold', 'scan', 'cloud', 'reveal', 'conn']) p[n] += (target[n] - p[n]) * k

    if (wrap.current && lastClip.current !== target.clip) {
      wrap.current.style.clipPath = target.clip === 'none' ? '' : target.clip
      lastClip.current = target.clip
    }

    const vp = state.viewport.getCurrentViewport(camera, [0, 0, 0])
    // portrait screens get a wider drone so it doesn't look tiny on phones
    const sizeByW = ((vp.width < vp.height ? 0.8 : 0.47) * vp.width) / BASE_SPAN
    const sizeByH = (0.62 * vp.height) / BASE_SPAN
    const unit = Math.min(sizeByW, sizeByH * 1.6)
    const t = state.clock.elapsedTime
    const hover = Math.sin(t * 1.6) * 0.012 * vp.height * (1 - p.fold)

    // mouse influence: weaker while folded (it's "parked")
    const inf = 1 - p.fold * 0.6
    p.mx = m.x * inf
    p.my = m.y * inf

    outer.current.position.set(
      (p.x + m.x * 0.018 * inf) * vp.width,
      (p.y + m.y * 0.014 * inf) * vp.height + hover,
      0
    )
    outer.current.scale.setScalar(unit * p.s)
    // look at the cursor: cursor above → we see more of the top
    outer.current.rotation.x = p.rx + m.y * 0.16 * inf - leanY * 0.25 * inf
    yaw.current.rotation.y = p.ry + m.x * 0.3 * inf + Math.sin(t * 0.7) * 0.025
    // bank into the movement while it catches up, like a real quad accelerating
    bank.current.rotation.z = p.rz - m.x * 0.06 * inf - leanX * 0.45 * inf + Math.sin(t * 1.1) * 0.015 * (1 - p.fold)
  })

  return (
    <group ref={outer}>
      <TerrainCloud pose={pose} />
      <StreamCloud pose={pose} />
      <group ref={yaw}>
        <group ref={bank}>
          <Drone pose={pose} />
        </group>
      </group>
    </group>
  )
}

export default function Stage() {
  const wrap = useRef()
  return (
    <div className="stage" ref={wrap} aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 24, position: [0, 0, 12], near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.toneMappingExposure = 1.0
        }}
      >
        <Env />
        <hemisphereLight args={['#ffffff', '#7d888d', 0.55]} />
        <directionalLight position={[-3, 7, 5]} intensity={1.9} />
        <directionalLight position={[5, 1, 3]} intensity={0.5} color="#e4eef2" />
        <directionalLight position={[0, -4, -4]} intensity={0.25} color="#cfe0e6" />
        <Rig wrap={wrap} />
      </Canvas>
    </div>
  )
}
