import { Compass, Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="workspace">
      <section className="panel recovery-panel">
        <Compass size={48} />

        <div className="eyebrow">
          CHRONOSLAB / 404
        </div>

        <h1>Workspace not found</h1>

        <p>
          The requested workspace does not exist.
          Use the sidebar to continue your analysis.
        </p>

        <Link to="/" className="primary-button">
          <Home size={16} />
          Return to overview
        </Link>
      </section>
    </div>
  )
}
