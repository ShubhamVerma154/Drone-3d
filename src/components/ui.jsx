import { useRef } from 'react'
import { useScroll, store, clamp } from '../lib/store'

/** Huge section title with a numbered circle; letters fade from pale to ink as it enters. */
export function SectionHead({ title, num, id }) {
  const ref = useRef()
  useScroll(() => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const p = clamp((store.vh - r.top) / (store.vh * 0.55))
    el.style.setProperty('--p', p.toFixed(3))
  })
  return (
    <div className="shead" ref={ref} data-sec={id}>
      <h2 className="shead__title" aria-label={title}>
        {title.split('').map((c, i) => (
          <span key={i} style={{ '--i': i / Math.max(1, title.length - 1) }}>
            {c}
          </span>
        ))}
      </h2>
      <span className="shead__num mono">{num}</span>
    </div>
  )
}

/** Animated 3×3 pixel icon used beside "Scroll Down" and as the spinner. */
export function PixelIcon() {
  return (
    <span className="pixel" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <i key={i} style={{ animationDelay: `${(i * 137) % 900}ms` }} />
      ))}
    </span>
  )
}

export function Bracket({ children, className = '' }) {
  return <span className={`mono label ${className}`}>[ {children} ]</span>
}

/** Words that fill in one by one, driven by a 0-1 progress the parent sets on --p. */
export function RevealWords({ words, className = '' }) {
  const n = words.length
  return (
    <span className={`reveal ${className}`}>
      {words.map(([w, key], i) => (
        <span
          key={i}
          className={`reveal__w ${key ? 'is-key' : ''}`}
          style={{ '--a': (i / n).toFixed(3), '--b': ((i + 1) / n).toFixed(3) }}
        >
          {w}{' '}
        </span>
      ))}
    </span>
  )
}
