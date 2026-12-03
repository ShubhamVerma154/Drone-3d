import { BRAND } from '../content'
import { Bracket } from '../components/ui'

export default function Landing() {
  return (
    <section id="landing" className="landing">
      <div className="landing__row">
        <Bracket>{BRAND}</Bracket>
        <Bracket>D:02 M:CIF</Bracket>
      </div>
      <div className="landing__pad" />
    </section>
  )
}
