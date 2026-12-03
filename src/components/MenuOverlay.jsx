import { nav, BRAND } from '../content'
import { scrollToId } from '../lib/store'

export default function MenuOverlay({ open, onClose }) {
  const go = (id) => {
    onClose()
    // wait for lenis to restart before scrolling
    setTimeout(() => scrollToId(id), 60)
  }
  return (
    <div className={`menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="menu__panel">
        <div className="menu__intro">
          <span className="mono label">[ {BRAND} ]</span>
          <p>
            A concept flight through an inspection drone: watch it map terrain, hold a live link and pack itself
            away as you move down the page.
          </p>
        </div>
        <ul className="menu__list">
          {nav.map((n, i) => (
            <li key={n.id}>
              <button onClick={() => go(n.id)}>
                <span className="mono menu__idx">{String(i + 1).padStart(2, '0')}</span>
                <span className="menu__label">{n.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="menu__scrim" onClick={onClose} />
    </div>
  )
}
