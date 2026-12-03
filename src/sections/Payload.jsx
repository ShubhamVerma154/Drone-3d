import { useRef } from 'react'
import { payload } from '../content'
import { SectionHead, RevealWords } from '../components/ui'
import { useScroll, viewProgress } from '../lib/store'

const toWords = (s) => s.split(' ').map((w) => [w, true])

export default function Payload() {
  const ref = useRef()
  useScroll(() => {
    const p = viewProgress('payload', 0.55, -0.35)
    ref.current?.style.setProperty('--p', p.toFixed(3))
  })
  return (
    <section id="payload" className="payload" ref={ref}>
      <SectionHead title="Gear" num="3" id="payload" />
      <div className="payload__grid">
        <span className="mono label dot-label">{payload.label}</span>
        <div className="payload__copy">
          <p className="body-l">
            <RevealWords words={toWords(payload.p1)} className="soft" />
          </p>
          <p className="body-l">
            <RevealWords words={toWords(payload.p2)} className="soft" />
          </p>
        </div>
      </div>
    </section>
  )
}
