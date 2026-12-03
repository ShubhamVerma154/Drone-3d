import { useState } from 'react'
import { capabilities } from '../content'
import { SectionHead, Bracket } from '../components/ui'
import { useScroll, pinProgress, store } from '../lib/store'

export default function Capabilities() {
  const [active, setActive] = useState(0)
  useScroll(() => {
    const p = pinProgress('capabilities')
    const idx = Math.min(2, Math.floor(p * 3 * 0.999))
    setActive((a) => (a === idx ? a : idx))
  })

  const jump = (k) => {
    const s = store.layout.capabilities
    if (!s || !store.lenis) return
    const len = s.h - store.vh
    store.lenis.scrollTo(s.top + len * ((k + 0.45) / 3), { duration: 1.4 })
  }

  const c = capabilities[active]
  return (
    <section id="capabilities" className="caps">
      <div className="caps__sticky">
        <SectionHead title="Capabilities" num="5" id="capabilities" />
        <div className="caps__grid">
          <div className="caps__left">
            <ul className="caps__tabs">
              {capabilities.map((t, k) => (
                <li key={t.name}>
                  <button className={k === active ? 'is-active' : ''} onClick={() => jump(k)}>
                    {t.name}
                  </button>
                </li>
              ))}
            </ul>
            <Bracket>TECH</Bracket>
          </div>
          <div className="caps__box" id="caps-box" />
          <div className="caps__right">
            <div className="caps__info" key={active}>
              <span className="caps__value">{c.value}</span>
              <p className="caps__text">{c.text}</p>
            </div>
            <Bracket className="caps__stats">STATS</Bracket>
          </div>
        </div>
      </div>
    </section>
  )
}
