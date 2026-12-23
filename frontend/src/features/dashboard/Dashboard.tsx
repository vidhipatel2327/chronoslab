import {
  Activity,
  BrainCircuit,
  Database,
  Layers,
  Cpu,
  HardDrive,
  MemoryStick,
  ArrowUpRight,
  FlaskConical,
  ChartLine,
  AlertCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { WelcomeGuide } from '../help/WelcomeGuide'
import type { LucideIcon } from 'lucide-react'

import {
  useCapabilities,
  useResources,
} from '../../hooks/useSystem'

import { useOverview } from '../../hooks/useOverview'

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string
  value: string | number
  description: string
  icon: LucideIcon
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">
          <Icon size={19} />
        </div>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-description">{description}</div>
    </article>
  )
}

function ResourceMeter({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: number | undefined
  detail: string
  icon: LucideIcon
}) {
  return (
    <div className="resource-meter">
      <div className="resource-label">
        <Icon size={17} />
        <span>{label}</span>
        <strong>
          {value === undefined ? '—' : `${value.toFixed(1)}%`}
        </strong>
      </div>
      <div
        className="meter-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="meter-fill"
          style={{
            width: `${Math.min(100, Math.max(0, value ?? 0))}%`,
          }}
        />
      </div>
      <div className="resource-detail">{detail}</div>
    </div>
  )
}

function gigabytes(bytes: number) {
  return `${(bytes / 1024 ** 3).toFixed(1)} GiB`
}

export function Dashboard() {
  const capabilities = useCapabilities()
  const resources = useResources()
  const overview = useOverview()

  const hardware = resources.data
  const data = overview.data

  const modelCount = capabilities.data
    ? Object.values(capabilities.data.forecasting_models)
        .reduce((total, group) => total + group.length, 0)
    : '—'

  return (
    <div className="workspace dashboard">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MISSION CONTROL / OVERVIEW</div>
          <h1>Intelligence overview</h1>
          <p>
            Your local environment for predictive analytics,
            scientific computing and machine learning.
          </p>
        </div>

        <Link className="primary-button" to="/datasets">
          <Database size={17} />
          Explore datasets
          <ArrowUpRight size={15} />
        </Link>
      </div>

      {(overview.isError || capabilities.isError) && (
        <div className="error-banner" role="alert">
          <AlertCircle size={18} />
          Backend data is unavailable. Start the Python API
          to enable live monitoring.
        </div>
      )}

      <WelcomeGuide />

      <section className="metric-grid">
        <MetricCard
          label="Forecasting models"
          value={modelCount}
          description="Statistical, ML and neural"
          icon={BrainCircuit}
        />
        <MetricCard
          label="Detection methods"
          value={capabilities.data?.anomaly_methods.length ?? '—'}
          description="Statistical and unsupervised"
          icon={Activity}
        />
        <MetricCard
          label="Registered datasets"
          value={data?.datasets ?? '—'}
          description="Local analytical data"
          icon={Database}
        />
        <MetricCard
          label="Registered models"
          value={data?.models ?? '—'}
          description="Persistent model versions"
          icon={Layers}
        />
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>System resources</h2>
              <p>Live computational environment</p>
            </div>
            <Cpu size={20} />
          </div>

          <ResourceMeter
            label="CPU utilization"
            value={hardware?.cpu.usage_percentage}
            detail={hardware
              ? `${hardware.cpu.logical_cores ?? 'Unknown'} logical cores`
              : 'Waiting for system data'}
            icon={Cpu}
          />

          <ResourceMeter
            label="Memory utilization"
            value={hardware?.memory.usage_percentage}
            detail={hardware
              ? `${gigabytes(hardware.memory.used_bytes)} / ${gigabytes(hardware.memory.total_bytes)}`
              : 'Waiting for system data'}
            icon={MemoryStick}
          />

          <ResourceMeter
            label="Storage utilization"
            value={hardware?.storage.usage_percentage}
            detail={hardware
              ? `${gigabytes(hardware.storage.free_bytes)} available`
              : 'Waiting for system data'}
            icon={HardDrive}
          />

          <div className="hardware-footer">
            <span>Architecture</span>
            <strong>{hardware?.architecture ?? '—'}</strong>
            <span>Python</span>
            <strong>{hardware?.python ?? '—'}</strong>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Analytical capabilities</h2>
              <p>Available forecasting engines</p>
            </div>
            <BrainCircuit size={20} />
          </div>

          {Object.entries(
            capabilities.data?.forecasting_models ?? {},
          ).map(([family, models]) => (
            <div className="capability-group" key={family}>
              <div className="capability-heading">
                <strong>{family.replaceAll('_', ' ')}</strong>
                <span>{models.length} models</span>
              </div>
              <div className="model-tags">
                {models.map((model) => (
                  <span className="model-tag" key={model}>
                    {model.replaceAll('_', ' ')}
                  </span>
                ))}
              </div>
            </div>
          ))}

          {!capabilities.data && (
            <p className="empty-state">
              {capabilities.isPending
                ? 'Loading capabilities…'
                : 'Capabilities unavailable.'}
            </p>
          )}
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent experiments</h2>
              <p>Persistent machine learning history</p>
            </div>
            <FlaskConical size={20} />
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Experiment</th>
                  <th>Status</th>
                  <th>RMSE</th>
                </tr>
              </thead>
              <tbody>
                {data?.experiments.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{item.model_name}</small>
                    </td>
                    <td>
                      <span className={`job-status ${item.status}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="mono">
                      {item.metrics.rmse?.toFixed(3) ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!data?.experiments.length && (
            <p className="empty-state">
              {overview.isPending
                ? 'Loading experiments…'
                : overview.isError
                  ? 'Experiments unavailable.'
                  : 'No experiments recorded yet.'}
            </p>
          )}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Background operations</h2>
              <p>Analytical execution monitoring</p>
            </div>
            <ChartLine size={20} />
          </div>

          {data?.jobs.slice(0, 5).map((job) => (
            <div className="job-row" key={job.id}>
              <div className="resource-label">
                <strong>{job.name}</strong>
                <span className={`job-status ${job.status}`}>
                  {job.status}
                </span>
              </div>
              <div className="meter-track">
                <div
                  className="meter-fill"
                  style={{ width: `${job.progress}%` }}
                />
              </div>
              <div className="resource-detail">
                {job.message} · {job.progress}%
              </div>
            </div>
          ))}

          {!data?.jobs.length && (
            <div className="empty-state">
              <Activity size={28} />
              <p>
                {overview.isPending
                  ? 'Loading operations…'
                  : overview.isError
                    ? 'Job status unavailable.'
                    : 'No background operations in this session.'}
              </p>
            </div>
          )}
        </article>
      </section>
    </div>
  )
}
