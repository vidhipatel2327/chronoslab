import {
  AlertCircle,
  RefreshCw,
} from 'lucide-react'

import { useHealth } from '../../hooks/useSystem'

export function ConnectionNotice() {
  const health = useHealth()

  const unavailable =
    health.isError ||
    (
      health.isSuccess &&
      health.data.status !== 'healthy'
    )

  if (!unavailable) return null

  return (
    <section className="connection-notice" role="status">
      <AlertCircle size={22} />

      <div>
        <strong>Backend connection unavailable</strong>

        <p>
          Your analytical engine is not responding.
          Start the ChronosLab backend and retry
          the connection.
        </p>

        <details>
          <summary>How do I reconnect?</summary>

          <p>
            Open a terminal in the ChronosLab project
            directory and activate the Python environment.
          </p>

          <pre>{`source .venv/bin/activate
python -m uvicorn chronoslab.api.main:app --host 127.0.0.1 --port 8000`}</pre>

          <p>
            Keep the backend terminal running while
            using ChronosLab.
          </p>
        </details>
      </div>

      <button
        type="button"
        className="secondary-button"
        disabled={health.isFetching}
        onClick={() => void health.refetch()}
      >
        <RefreshCw
          size={15}
          className={health.isFetching ? 'spinner' : ''}
        />

        {health.isFetching ? 'Checking...' : 'Retry'}
      </button>
    </section>
  )
}
