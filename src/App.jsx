import { useEffect, useState } from 'react'
import Lenis from 'lenis'
import { store, emit, measure } from './lib/store'
import Preloader from './components/Preloader'
import Header from './components/Header'
import MenuOverlay from './components/MenuOverlay'
import Stage from './three/Stage'
import Hero from './sections/Hero'
import Intro from './sections/Intro'
import Payload from './sections/Payload'
import Stats from './sections/Stats'
import Solutions from './sections/Solutions'
import Capabilities from './sections/Capabilities'
import Software from './sections/Software'
import Landing from './sections/Landing'
import Footer from './sections/Footer'

export default function App() {
  const [loaded, setLoaded] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)

    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 })
    store.lenis = lenis
    lenis.stop()
    lenis.on('scroll', (l) => {
      store.y = l.scroll
      store.vel = l.velocity
      emit()
    })

    let raf
    const loop = (t) => {
      lenis.raf(t)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    measure()
    const ro = new ResizeObserver(() => measure())
    ro.observe(document.body)
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', measure)
      lenis.destroy()
      store.lenis = null
    }
  }, [])

  useEffect(() => {
    if (!store.lenis) return
    if (loaded && !menu) store.lenis.start()
    else store.lenis.stop()
  }, [loaded, menu])

  return (
    <>
      <Preloader onDone={() => setLoaded(true)} />
      <Header menuOpen={menu} onMenu={() => setMenu((m) => !m)} />
      <MenuOverlay open={menu} onClose={() => setMenu(false)} />
      <Stage />
      <main className={loaded ? 'is-loaded' : ''}>
        <Hero />
        <Intro />
        <Payload />
        <Stats />
        <Solutions />
        <Capabilities />
        <Software />
        <Landing />
      </main>
      <Footer />
    </>
  )
}
