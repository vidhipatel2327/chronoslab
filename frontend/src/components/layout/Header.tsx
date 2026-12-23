import { Activity, Clock3, Cpu, ExternalLink } from 'lucide-react'
import { useHealth, useCapabilities } from '../../hooks/useSystem'

export function Header() {
  const health = useHealth()
  const capabilities = useCapabilities()

  const online =
    health.isSuccess && health.data.status === 'healthy'

  return (
    <header className="app-header">
      <div className="header-context">
        <Clock3 size={17} />
        <span>Time-Series Intelligence Platform</span>
      </div>

      <div className="header-actions">
        <span className="header-chip">
          <Cpu size={15} />
          {capabilities.data
            ? capabilities.data.hardware.mps
              ? 'Apple MPS'
              : capabilities.data.hardware.cuda
                ? 'CUDA'
                : 'CPU'
            : 'Hardware unknown'}
        </span>

        <span className={`status-chip ${online ? 'online' : 'offline'}`}>
          <Activity size={14} />
          {health.isPending
            ? 'Connecting'
            : online
              ? 'Backend online'
              : 'Backend offline'}
        </span>

        <a
          className="header-chip"
          href="http://127.0.0.1:8000/docs"
          target="_blank"
          rel="noreferrer"
        >
          API <ExternalLink size={13} />
        </a>
      </div>
    </header>
  )
}
