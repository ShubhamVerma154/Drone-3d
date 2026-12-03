import { BRAND } from '../content'
import { Logo } from '../components/Header'
import { Bracket } from '../components/ui'

const platform = ['LiDAR Module', 'Flight Planner', 'Cloud Processing', 'Fleet API', 'Reports', 'Support']
const services = ['Asset Inspection', 'Digital Twins', 'Corridor Mapping', 'Volume Surveys', 'Training', 'Consulting']

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__coords">
        <Bracket>52.2297° N</Bracket>
        <Bracket>21.0122° E</Bracket>
      </div>
      <div className="footer__grid">
        <p className="footer__lead">This page is a concept demo. Planning an inspection program?</p>
        <div className="footer__cta">
          <p className="footer__big">
            Let&apos;s map, model and monitor your assets <span className="muted">from the air.</span>
          </p>
          <a className="btn" href="mailto:hello@example.com">
            Contact Us
          </a>
          <div className="footer__cols">
            <div>
              <h4>Platform</h4>
              <ul>{platform.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <h4>Services</h4>
              <ul>{services.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        </div>
      </div>
      <div className="footer__brand">
        <Logo size={34} />
        <span>{BRAND}</span>
      </div>
      <div className="footer__legal mono">
        <span>All product names are used for demonstration only. Concept project.</span>
        <span>© {new Date().getFullYear()} {BRAND}. All rights reserved.</span>
      </div>
    </footer>
  )
}
