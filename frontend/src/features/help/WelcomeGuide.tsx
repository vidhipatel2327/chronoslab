import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Upload,
  Database,
  BookOpen,
  ChartLine,
  Rocket,
  X,
  ShieldCheck,
} from 'lucide-react'

export function WelcomeGuide() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(
        'chronoslab-welcome-dismissed',
      ) === 'true'
    } catch {
      return false
    }
  })

  function dismiss() {
    setDismissed(true)

    try {
      localStorage.setItem(
        'chronoslab-welcome-dismissed',
        'true',
      )
    } catch {
      // Continue when browser storage is unavailable.
    }
  }

  function openHelp() {
    window.dispatchEvent(new Event('chronoslab:help'))
  }

  if (dismissed) {
    return (
      <div className="welcome-reopen">
        <button
          type="button"
          className="experiment-secondary-button"
          onClick={() => {
            setDismissed(false)

            try {
              localStorage.removeItem(
                'chronoslab-welcome-dismissed',
              )
            } catch {
              // Browser storage is optional.
            }
          }}
        >
          <Rocket size={15} />
          Show quick-start guide
        </button>
      </div>
    )
  }

  return (
    <section className="welcome-guide">
      <div className="welcome-heading">
        <Rocket size={28} />

        <div>
          <div className="eyebrow">YOUR ANALYTICAL JOURNEY</div>
          <h2>Welcome to ChronosLab</h2>
          <p>
            Explore historical data, predict future trends,
            detect unusual events and understand machine
            learning predictions without writing code.
          </p>
        </div>

        <button
          type="button"
          className="help-close"
          aria-label="Dismiss welcome guide"
          onClick={dismiss}
        >
          <X size={19} />
        </button>
      </div>

      <div className="welcome-grid">
        <Link className="welcome-action" to="/datasets">
          <Upload size={25} />
          <strong>Bring your own data</strong>
          <p>Upload a CSV, Excel or other supported dataset.</p>
          <span>Upload dataset →</span>
        </Link>

        <Link className="welcome-action" to="/datasets">
          <Database size={25} />
          <strong>Try demonstration data</strong>
          <p>Import sample data from the dataset library.</p>
          <span>Explore samples →</span>
        </Link>

        <button
          type="button"
          className="welcome-action"
          onClick={openHelp}
        >
          <BookOpen size={25} />
          <strong>Learn the platform</strong>
          <p>Discover workspace guides and analytical concepts.</p>
          <span>Open user guide →</span>
        </button>

        <Link className="welcome-action" to="/forecasting">
          <ChartLine size={25} />
          <strong>Generate a forecast</strong>
          <p>Predict future observations using historical data.</p>
          <span>Forecast Studio →</span>
        </Link>
      </div>

      <div className="welcome-privacy">
        <ShieldCheck size={17} />
        Local analytical processing. No external AI API required.
      </div>
    </section>
  )
}
