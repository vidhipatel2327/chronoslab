import {
  Layers3,
  Eye,
} from 'lucide-react'

import type {
  RegisteredModel,
} from '../../types/registry'

import {
  getVersionHistory,
  formatArtifactSize,
} from '../../utils/registry'

import {
  formatMetric,
  formatExperimentDate,
} from '../../utils/experiments'

export function RegistryVersionHistory({
  records,
  model,
  onInspect,
}: {
  records: RegisteredModel[]
  model: RegisteredModel
  onInspect: (id: string) => void
}) {
  const versions = getVersionHistory(
    records,
    model.name,
  )

  return (
    <div className="experiment-detail-section">
      <h3>
        <Layers3 size={18} />
        Model version history
      </h3>

      <p className="experiment-information">
        {versions.length} registered versions of
        {' '}{model.name}.
      </p>

      <div className="experiment-table-scroll">
        <table className="experiment-table">
          <thead>
            <tr>
              <th>Version</th>
              <th>Status</th>
              <th>Artifact size</th>
              <th>Recorded RMSE</th>
              <th>Created</th>
              <th>Inspect</th>
            </tr>
          </thead>

          <tbody>
            {versions.map((record) => (
              <tr
                key={record.id}
                className={
                  record.id === model.id
                    ? 'experiment-active-row'
                    : ''
                }
              >
                <td>
                  v{record.version}

                  {record.version === versions[0]?.version && (
                    <small className="registry-latest">
                      Latest
                    </small>
                  )}
                </td>

                <td>
                  <span
                    className={`experiment-status ${
                      record.status === 'active'
                        ? 'experiment-status-completed'
                        : ''
                    }`}
                  >
                    {record.status}
                  </span>
                </td>

                <td>
                  {formatArtifactSize(
                    record.artifact_bytes,
                  )}
                </td>

                <td>
                  {formatMetric(record.metrics.rmse)}
                </td>

                <td>
                  {formatExperimentDate(
                    record.created_at,
                  )}
                </td>

                <td>
                  <button
                    type="button"
                    className="experiment-icon-button"
                    aria-label={`Inspect version ${record.version}`}
                    onClick={() =>
                      onInspect(record.id)
                    }
                  >
                    <Eye size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
