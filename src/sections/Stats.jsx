import { useRef, useState } from 'react'
import { stats } from '../content'
import { Bracket } from '../components/ui'
import { useScroll, pinProgress } from '../lib/store'

export default function Stats() {
  const [active, setActive] = useState(0)
  const arcs = useRef()
  useScroll(() => {
    const p = pinProgress('tech')
    const idx = Math.min(stats.length - 1, Math.floor(p * stats.length * 0.999))
    setActive((a) => (a === idx ? a : idx))
    arcs.current?.style.setProperty('--p', p.toFixed(4))
  })

  return (
    <section id="tech" className="tech">
      <div className="tech__sticky">
        <div className="tech__arcs" ref={arcs} aria-hidden="true">
          <svg viewBox="-500 -500 1000 1000">
            <circle r="490" className="arc arc--outer" />
            <circle r="360" className="arc arc--inner" />
            <g className="arc__ticks">
              {Array.from({ length: 48 }).map((_, i) => {
                const a = (i / 48) * Math.PI * 2
                return <circle key={i} cx={Math.cos(a) * 490} cy={Math.sin(a) * 490} r={i % 6 === 0 ? 3 : 1.4} />
              })}
            </g>
            <g className="arc__marker">
              <circle cx="0" cy="-360" r="5" />
            </g>
          </svg>
        </div>

        <div className="tech__label">
          <Bracket>{stats[active].key}</Bracket>
        </div>
        <div className="tech__spinner">
          <span className="spinner" />
        </div>

        <div className="tech__row">
          {stats.map((s, i) => (
            <div key={s.key} className={`tech__cell ${i === active ? 'is-active' : ''}`}>
              <span className="tech__value">{s.value}</span>
              <Bracket>{s.label}</Bracket>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
