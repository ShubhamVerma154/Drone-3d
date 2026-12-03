import { useEffect, useState } from 'react'

export default function Preloader({ onDone }) {
  const [n, setN] = useState(0)
  const [hide, setHide] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    let raf
    let finished = false
    const start = performance.now()
    const dur = 1700
    const finish = () => {
      if (finished) return
      finished = true
      setN(100)
      setTimeout(() => {
        setHide(true)
        onDone?.()
        setTimeout(() => setGone(true), 900)
      }, 250)
    }
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur)
      setN(Math.round((1 - Math.pow(1 - p, 3)) * 100))
      if (p < 1) raf = requestAnimationFrame(tick)
      else finish()
    }
    raf = requestAnimationFrame(tick)
    // safety net for throttled/background tabs where rAF is paused
    const safety = setTimeout(finish, dur + 800)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(safety)
    }
  }, [])

  if (gone) return null
  return (
    <div className={`preloader ${hide ? 'is-hidden' : ''}`}>
      <span className="mono preloader__count">{n}</span>
    </div>
  )
}
