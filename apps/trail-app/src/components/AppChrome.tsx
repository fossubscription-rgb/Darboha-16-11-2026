import { Link } from 'react-router-dom'
import { PrototypeBanner } from './PrototypeBanner'

type Props = {
  children: React.ReactNode
  meta?: string
}

export function AppChrome({ children, meta = 'Self-guided map' }: Props) {
  return (
    <div className="app-shell">
      <PrototypeBanner />
      <header className="app-header">
        <Link to="/" className="brand">
          Darboha <em>Trail</em>
        </Link>
        <p className="header-meta">{meta}</p>
      </header>
      <main className="main">{children}</main>
    </div>
  )
}
