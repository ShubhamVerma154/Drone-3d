import { BRAND, hero } from '../content'
import { PixelIcon } from '../components/ui'
import { scrollToId } from '../lib/store'

export default function Hero() {
  return (
    <section id="hero" className="hero">
      <div className="hero__stage">
        <div className="hero__word" aria-hidden="true">
          {BRAND}
        </div>
      </div>
      <div className="hero__bottom">
        <p className="hero__lead">
          <span>{hero.line1}</span>
          <span className="muted">{hero.line2}</span>
        </p>
        <button className="hero__scroll" onClick={() => scrollToId('intro')}>
          Scroll Down <PixelIcon />
        </button>
      </div>
    </section>
  )
}
