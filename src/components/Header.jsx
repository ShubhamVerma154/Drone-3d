import { useEffect, useState } from 'react'
import { BRAND } from '../content'
import { scrollToId } from '../lib/store'

export function Logo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 2.5 12 9l8-6.5L21.5 4 15 12l6.5 8-1.5 1.5L12 15l-8 6.5L2.5 20 9 12 2.5 4Z"
        fill="currentColor"
      />
      <circle cx="12" cy="12" r="1.6" fill="#fdfdfd" />
    </svg>
  )
}

function useGmtClock() {
  const fmt = () => {
    const d = new Date()
    let h = d.getUTCHours()
    const m = String(d.getUTCMinutes()).padStart(2, '0')
    const ap = h >= 12 ? 'pm' : 'am'
    h = h % 12 || 12
    return `GMT ${h}:${m} ${ap}`
  }
  const [t, setT] = useState(fmt)
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 10000)
    return () => clearInterval(id)
  }, [])
  return t
}

export default function Header({ menuOpen, onMenu }) {
  const clock = useGmtClock()
  return (
    <header className="header">
      <button className="header__brand" onClick={() => scrollToId('hero')}>
        <Logo />
        <span className="header__name">{BRAND}</span>
      </button>
      <p className="header__tag">
        <span className="header__dot" /> LiDAR Drone Scanning
      </p>
      <p className="header__center">Interactive 3D Concept</p>
      <p className="header__clock">{clock}</p>
      <button className="header__menu" onClick={onMenu}>
        {menuOpen ? 'close' : 'menu'}
      </button>
    </header>
  )
}
