import { useRef } from 'react'
import { intro } from '../content'
import { RevealWords } from '../components/ui'
import { useScroll, viewProgress } from '../lib/store'

export default function Intro() {
  const ref = useRef()
  useScroll(() => {
    // reveal while the section travels from 75% of the viewport to the top
    const p = viewProgress('intro', 0.75, -0.15)
    ref.current?.style.setProperty('--p', p.toFixed(3))
  })
  return (
    <section id="intro" className="intro" ref={ref}>
      <div className="intro__line" />
      <h2 className="intro__text">
        <RevealWords words={intro} />
      </h2>
    </section>
  )
}
