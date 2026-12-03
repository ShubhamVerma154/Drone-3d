import { useEffect, useMemo, useRef, useState } from 'react'
import { software } from '../content'
import { SectionHead } from '../components/ui'
import TerrainScan from '../three/TerrainScan'

function Level({ level }) {
  return (
    <span className="lvl" aria-label={`level ${level} of 3`}>
      {[1, 2, 3].map((k) => (
        <i key={k} className={k <= level ? 'on' : ''} />
      ))}
    </span>
  )
}

function CloseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 1l10 10M11 1 1 11" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

// deterministic bar heights per point for the "load index" chart
function useBars(seed) {
  return useMemo(() => {
    let s = seed * 9301 + 49297
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    return Array.from({ length: 22 }, () => ({ h: 25 + r() * 70, m: r() * 0.55, d: r() * 2 }))
  }, [seed])
}

function Panel({ point, index, onClose }) {
  const bars = useBars(index + 1)
  if (!point) return null
  return (
    <div className="tpanel__inner" key={point.id}>
      <div className="tcard__head">
        <span className="mono">POINT {point.id}</span>
        <button onClick={onClose} aria-label="Close point details">
          <CloseIcon />
        </button>
      </div>
      <div className="tpanel__intro">
        <h3>{point.title}</h3>
        <p>{point.text}</p>
      </div>
      <div className="tpanel__risk">
        <div className="tpanel__row">
          <span className="mono">RISK LEVEL:</span>
          <Level level={point.level} />
        </div>
        <span className="tpanel__big">{point.risk}</span>
        <div className="tpanel__conf">
          <div className="tpanel__fill" style={{ width: `${point.confidence}%` }} />
          <span className="mono tpanel__clabel">CONFIDENCE</span>
          <span className="tpanel__cval">{point.confidence}%</span>
        </div>
      </div>
      <div className="tpanel__chart">
        <span className="mono tpanel__status">{point.status}</span>
        <div className="tpanel__bars">
          {bars.map((b, i) => (
            <span key={i} style={{ '--h': `${b.h}%`, '--m': b.m, '--d': `${b.d}s` }} />
          ))}
        </div>
        <span className="mono tpanel__foot">LOAD INDEX</span>
      </div>
    </div>
  )
}

export default function Software() {
  const pts = software.points
  const [active, setActive] = useState(null)
  const [shown, setShown] = useState(false)
  const wrap = useRef()
  const pinRefs = useRef([])
  const stemRefs = useRef([])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.35 })
    io.observe(wrap.current)
    const onKey = (e) => e.key === 'Escape' && setActive(null)
    window.addEventListener('keydown', onKey)
    return () => {
      io.disconnect()
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const toggle = (i) => setActive((a) => (a === i ? null : i))
  // keep the last point's content while the panel slides out
  const last = useRef(0)
  if (active != null) last.current = active

  return (
    <section id="software" className="software">
      <SectionHead title="Software" num="6" id="software" />
      <div className="payload__grid">
        <span className="mono label dot-label">{software.label}</span>
        <p className="body-l software__text">{software.text}</p>
      </div>

      <div className={`terrain ${active != null ? 'has-active' : ''}`} ref={wrap}>
        <TerrainScan points={pts} active={active} shown={shown} wrapRef={wrap} pinRefs={pinRefs} stemRefs={stemRefs} />

        <svg className="terrain__stems" aria-hidden="true">
          {pts.map((p, i) => (
            <line key={p.id} ref={(el) => (stemRefs.current[i] = el)} />
          ))}
        </svg>

        {pts.map((p, i) => (
          <div
            key={p.id}
            ref={(el) => (pinRefs.current[i] = el)}
            className={`tpin ${active === i ? 'is-active' : ''} ${active != null && active !== i ? 'is-dim' : ''}`}
          >
            <button
              className="tpin__btn"
              onClick={() => toggle(i)}
              aria-label={`${active === i ? 'Hide' : 'Show'} point ${p.id}: ${p.title}`}
            >
              <span className="tpin__ico">{active === i ? '−' : '+'}</span>
            </button>
            <div className="tcard">
              <div className="tcard__head">
                <span className="mono">{p.id}</span>
                {active === i && (
                  <button onClick={() => setActive(null)} aria-label="Close">
                    <CloseIcon />
                  </button>
                )}
              </div>
              <div className="tcard__body">
                <h4>{p.title}</h4>
                <p>{p.text}</p>
              </div>
              <div className="tcard__foot">
                <span className="mono">RISK LEVEL:</span>
                <span className="mono tcard__risk">
                  {p.risk.toUpperCase()} <Level level={p.level} />
                </span>
              </div>
            </div>
          </div>
        ))}

        <aside className={`tpanel ${active != null ? 'is-open' : ''}`} aria-hidden={active == null}>
          <Panel point={pts[last.current]} index={last.current} onClose={() => setActive(null)} />
        </aside>
      </div>
    </section>
  )
}
