import { store, clamp, lerp, smooth } from '../lib/store'

/*
 * Scroll choreography for the drone.
 * Each keyframe sits at an absolute scroll position derived from the measured
 * section offsets, so the timing follows the layout at any viewport size.
 *
 * x / y  : offset from the anchor centre, in viewport fractions (y up)
 * s      : size, 1 ≈ drone spanning ~47% of the viewport width
 * rx     : camera elevation (look from above), ry: yaw, rz: bank
 * fold   : 0 deployed → 1 folded
 * scan   : LiDAR beam opacity · cloud: terrain opacity · reveal: scan radius
 * conn   : signal particle field opacity
 * anchor : 'screen' | 'box' (capabilities viewport) | 'land' (landing band)
 */

const DEF = { x: 0, y: 0, s: 1, rx: 0.12, ry: 0, rz: 0, fold: 0, scan: 0, cloud: 0, reveal: 0, conn: 0, anchor: 'screen' }
const NUM = ['s', 'rx', 'ry', 'rz', 'fold', 'scan', 'cloud', 'reveal', 'conn']

function build(L, vh) {
  const { hero, intro, payload, tech, solutions, capabilities: cap, landing } = L
  if (!hero || !cap || !landing) return [{ at: 0, ...DEF }]
  const k = (at, o) => ({ ...DEF, ...o, at })

  const capStart = cap.top
  const capLen = Math.max(1, cap.h - vh)
  const third = capLen / 3

  return [
    k(0, { x: 0, y: -0.06, s: 1, rx: 0.12, ry: 0, rz: 0 }),
    k(hero.h * 0.35, { x: 0.02, y: -0.02, s: 1, rx: 0.18, ry: -0.18, rz: 0.03 }),
    // intro — drone hovers on the right half, three-quarter view
    k(intro.top + intro.h / 2 - vh / 2, { x: 0.24, y: 0.07, s: 0.98, rx: 0.26, ry: -0.58, rz: 0.06 }),
    k(intro.top + intro.h - vh * 0.65, { x: 0.22, y: 0.04, s: 1.0, rx: 0.3, ry: -0.72, rz: 0.04 }),
    // payload — drops and banks under the copy
    k(payload.top + payload.h / 2 - vh / 2, { x: 0.1, y: -0.08, s: 1.12, rx: 0.36, ry: -0.6, rz: -0.12 }),
    // tech (pinned) — locked above the stats row, slow turntable
    k(tech.top, { x: 0, y: 0.17, s: 1.08, rx: 0.3, ry: -0.32, rz: 0 }),
    k(tech.top + (tech.h - vh) * 0.5, { x: 0, y: 0.17, s: 1.08, rx: 0.34, ry: 0.05, rz: 0 }),
    k(tech.top + (tech.h - vh), { x: 0, y: 0.17, s: 1.08, rx: 0.38, ry: 0.4, rz: 0 }),
    // solutions — climbs out, then settles over the right column scanning terrain
    k(solutions.top - vh * 0.1, { x: 0.12, y: 0.8, s: 0.8, rx: 0.5, ry: 0.1, rz: -0.15 }),
    k(solutions.top + vh * 0.55, { x: 0.25, y: 0.0, s: 0.46, rx: 0.55, ry: -0.75, scan: 1, cloud: 1, reveal: 1 }),
    k(solutions.top + solutions.h - vh * 0.8, { x: 0.25, y: 0.04, s: 0.46, rx: 0.6, ry: -0.45, scan: 1, cloud: 1, reveal: 1 }),
    k(solutions.top + solutions.h - vh * 0.3, { x: 0.25, y: 0.7, s: 0.46, rx: 0.6, ry: -0.3, scan: 0, cloud: 0, reveal: 1 }),
    // capabilities (pinned, clipped to the centre box)
    k(capStart - vh * 0.15, { anchor: 'box', y: -0.02, s: 0.62, rx: 0.32, ry: -0.55, scan: 0.3, cloud: 1, reveal: 0 }),
    k(capStart + third * 0.15, { anchor: 'box', y: 0.02, s: 0.62, rx: 0.36, ry: -0.45, scan: 1, cloud: 1, reveal: 0.05 }),
    k(capStart + third * 0.85, { anchor: 'box', y: 0.02, s: 0.62, rx: 0.4, ry: -0.2, scan: 1, cloud: 1, reveal: 1 }),
    k(capStart + third * 1.15, { anchor: 'box', y: 0, s: 0.62, rx: 0.22, ry: 0.15, conn: 1 }),
    k(capStart + third * 1.85, { anchor: 'box', y: 0, s: 0.62, rx: 0.2, ry: 0.4, conn: 1 }),
    k(capStart + third * 2.2, { anchor: 'box', y: 0.02, s: 0.78, rx: 0.95, ry: 0.75, rz: 0.3, fold: 1 }),
    k(capStart + capLen, { anchor: 'box', y: 0.02, s: 0.78, rx: 1.0, ry: 1.1, rz: 0.35, fold: 1 }),
    // landing — drops in from above and touches down
    k(landing.top - vh * 0.55, { anchor: 'land', y: 1.0, s: 0.8, rx: 0.1, ry: 0, rz: 0.06 }),
    k(landing.top + landing.h - vh, { anchor: 'land', y: -0.22, s: 0.8, rx: 0.1, ry: 0, rz: 0 }),
  ]
}

const els = {}
const rectOf = (id) => {
  if (!els[id] || !els[id].isConnected) els[id] = document.getElementById(id)
  return els[id]?.getBoundingClientRect()
}

function anchorPos(kf, rects) {
  const { vw, vh } = store
  if (kf.anchor === 'box' && rects.box) {
    const r = rects.box
    return [(r.left + r.width / 2 - vw / 2) / vw + kf.x, -(r.top + r.height / 2 - vh / 2) / vh + kf.y]
  }
  if (kf.anchor === 'land' && rects.land) {
    const r = rects.land
    return [(r.left + r.width / 2 - vw / 2) / vw + kf.x, -(r.top + r.height / 2 - vh / 2) / vh + kf.y]
  }
  return [kf.x, kf.y]
}

export function direct(out) {
  const { y, vh, vw, layout } = store
  const kfs = build(layout, vh)
  const rects = { box: rectOf('caps-box'), land: rectOf('landing'), sol: rectOf('solutions-visual') }

  let i = 0
  while (i < kfs.length - 1 && y >= kfs[i + 1].at) i++
  const a = kfs[i]
  const b = kfs[Math.min(i + 1, kfs.length - 1)]
  const t = a === b ? 0 : smooth(clamp((y - a.at) / Math.max(1, b.at - a.at)))

  const pa = anchorPos(a, rects)
  const pb = anchorPos(b, rects)
  out.x = lerp(pa[0], pb[0], t)
  out.y = lerp(pa[1], pb[1], t)
  for (const n of NUM) out[n] = lerp(a[n], b[n], t)

  // clip region: inside the capabilities box while it is the active stage,
  // inside the landing band at the end, unclipped elsewhere.
  const cap = layout.capabilities
  const sol = layout.solutions
  const land = layout.landing
  out.clip = 'none'
  if (cap && land && sol) {
    if (y > sol.top - vh * 0.1 && y <= cap.top - vh * 0.5 && rects.sol) {
      const r = rects.sol
      out.clip = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px)`
    } else if (y > cap.top - vh * 0.5 && y < land.top - vh && rects.box) {
      const r = rects.box
      out.clip = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px)`
      if (r.bottom < 0) out.clip = 'inset(100% 0 0 0)'
    } else if (y >= land.top - vh && rects.land) {
      const r = rects.land
      out.clip = `inset(${Math.max(0, r.top)}px 0 ${Math.max(0, vh - r.bottom)}px 0)`
    }
  }
  return out
}
