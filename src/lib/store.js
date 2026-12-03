import { useEffect, useRef } from 'react'

// A tiny mutable store shared by DOM sections and the WebGL scene.
// Lenis writes `y`; everything else reads it every frame without React renders.
export const store = {
  y: 0,
  vel: 0,
  vw: typeof window !== 'undefined' ? window.innerWidth : 1440,
  vh: typeof window !== 'undefined' ? window.innerHeight : 900,
  layout: {},
  lenis: null,
  ready: false,
}

export const SECTION_IDS = ['hero', 'intro', 'payload', 'tech', 'solutions', 'capabilities', 'software', 'landing']

const subs = new Set()
export function subscribe(fn) {
  subs.add(fn)
  fn(store)
  return () => subs.delete(fn)
}
export function emit() {
  subs.forEach((fn) => fn(store))
}

export function measure() {
  store.vw = window.innerWidth
  store.vh = window.innerHeight
  const sy = window.scrollY
  for (const id of SECTION_IDS) {
    const el = document.getElementById(id)
    if (!el) continue
    const r = el.getBoundingClientRect()
    store.layout[id] = { top: r.top + sy, h: r.height }
  }
  emit()
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (t) => t * t * (3 - 2 * t)

/** 0 → 1 while a section scrolls from `startVh` to `endVh` (viewport-height units relative to its top/bottom). */
export function pinProgress(id) {
  const s = store.layout[id]
  if (!s) return 0
  return clamp((store.y - s.top) / Math.max(1, s.h - store.vh))
}
export function viewProgress(id, a = 1, b = 0) {
  // a: section top at a*vh from viewport top → 0 ; section top at b*vh → 1
  const s = store.layout[id]
  if (!s) return 0
  const top = s.top - store.y
  return clamp((a * store.vh - top) / ((a - b) * store.vh))
}

/** Run `fn(store)` on every scroll tick; the latest closure is always used. */
export function useScroll(fn) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => subscribe((s) => ref.current(s)), [])
}

export function scrollToId(id) {
  const el = document.getElementById(id)
  if (!el) return
  if (store.lenis) store.lenis.scrollTo(el, { offset: 0, duration: 1.6, force: true })
  else el.scrollIntoView({ behavior: 'smooth' })
}
