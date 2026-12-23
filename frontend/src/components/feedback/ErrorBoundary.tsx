import { Component } from 'react'
import type { ReactNode, ErrorInfo } from 'react'
import {
  AlertTriangle,
  RefreshCw,
  Home,
} from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  failed: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    failed: false,
  }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ChronosLab rendering error:', error, info)
  }

  render() {
    if (!this.state.failed) {
      return this.props.children
    }

    return (
      <main className="recovery-screen" role="alert">
        <section className="panel recovery-panel">
          <AlertTriangle size={42} />

          <div className="eyebrow">
            CHRONOSLAB / APPLICATION RECOVERY
          </div>

          <h1>Something went wrong</h1>

          <p>
            ChronosLab encountered an unexpected interface
            error. Try reloading the application.
          </p>

          <p>
            Reloading may reset unsaved settings, but it
            does not delete your stored datasets,
            experiments or registered models.
          </p>

          <div className="recovery-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={16} />
              Reload application
            </button>

            <a href="/" className="secondary-button">
              <Home size={16} />
              Return to overview
            </a>
          </div>
        </section>
      </main>
    )
  }
}
