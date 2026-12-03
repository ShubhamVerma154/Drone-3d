import { useState } from 'react'
import { solutions } from '../content'
import { SectionHead } from '../components/ui'

export default function Solutions() {
  const [i, setI] = useState(0)
  const s = solutions[i]
  return (
    <section id="solutions" className="solutions">
      <SectionHead title="Solutions" num="4" id="solutions" />
      <div className="solutions__tabs" role="tablist">
        {solutions.map((t, k) => (
          <button
            key={t.name}
            role="tab"
            aria-selected={k === i}
            className={`solutions__tab ${k === i ? 'is-active' : ''}`}
            onClick={() => setI(k)}
          >
            {t.name}
          </button>
        ))}
      </div>
      <div className="solutions__body">
        <div className="solutions__copy" key={i}>
          <p className="body-l">{s.p1}</p>
          <p className="body-l">{s.p2}</p>
          <div className="solutions__stat">
            <span className="mono label">{s.stat.label}</span>
            <span className="solutions__statv">{s.stat.value}</span>
          </div>
        </div>
        <div className="solutions__visual" id="solutions-visual">
          <span className="solutions__axis" />
        </div>
      </div>
      <div className="solutions__tags">
        {s.tags.map((t) => (
          <span className="chip mono" key={t}>
            {t}
          </span>
        ))}
      </div>
    </section>
  )
}
