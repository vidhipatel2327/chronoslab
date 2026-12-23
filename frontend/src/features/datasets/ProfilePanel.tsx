import {
  ShieldCheck,
  AlertTriangle,
  Clock3,
  ChartColumn,
} from 'lucide-react'

import type { DatasetProfile } from '../../types/datasets'

function number(value: number | null | undefined) {
  return value == null
    ? '—'
    : value.toLocaleString(undefined, {
        maximumFractionDigits: 3,
      })
}

export function ProfilePanel({
  profile,
}: {
  profile: DatasetProfile
}) {
  const timestamp = profile.timestamp

  return (
    <>
      <section className="metric-grid">
        {[
          {
            label: 'Observations',
            value: profile.row_count.toLocaleString(),
            detail: 'Total dataset rows',
          },
          {
            label: 'Variables',
            value: profile.column_count,
            detail: `${profile.numeric_columns.length} numeric`,
          },
          {
            label: 'Quality score',
            value: `${profile.quality_score.toFixed(2)}%`,
            detail: 'Backend quality assessment',
          },
          {
            label: 'Missing cells',
            value: profile.missing_cells.toLocaleString(),
            detail: `${profile.missing_percentage.toFixed(3)}% missing`,
          },
        ].map((item) => (
          <article className="metric-card" key={item.label}>
            <div className="metric-top">{item.label}</div>
            <div className="metric-value">{item.value}</div>
            <div className="metric-description">
              {item.detail}
            </div>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Data quality</h2>
              <p>Completeness and integrity diagnostics</p>
            </div>
            <ShieldCheck size={20} />
          </div>

          <div className="quality-score">
            <strong>{profile.quality_score.toFixed(2)}</strong>
            <span>/ 100</span>
          </div>

          <div className="meter-track">
            <div
              className="meter-fill"
              style={{
                width: `${profile.quality_score}%`,
              }}
            />
          </div>

          <dl className="detail-grid">
            <dt>Duplicate rows</dt>
            <dd>{profile.duplicate_rows}</dd>

            <dt>Missing cells</dt>
            <dd>{profile.missing_cells}</dd>

            <dt>Memory footprint</dt>
            <dd>
              {(profile.memory_bytes / 1024 ** 2).toFixed(2)} MiB
            </dd>

            <dt>Categorical variables</dt>
            <dd>{profile.categorical_columns.length}</dd>
          </dl>

          {profile.warnings.map((warning) => (
            <div className="warning-banner" key={warning}>
              <AlertTriangle size={16} />
              {warning}
            </div>
          ))}
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Temporal intelligence</h2>
              <p>Timestamp and frequency analysis</p>
            </div>
            <Clock3 size={20} />
          </div>

          {timestamp ? (
            <dl className="detail-grid">
              <dt>Timestamp column</dt>
              <dd>{timestamp.column}</dd>

              <dt>Start date</dt>
              <dd>{timestamp.start_date?.slice(0, 10) ?? '—'}</dd>

              <dt>End date</dt>
              <dd>{timestamp.end_date?.slice(0, 10) ?? '—'}</dd>

              <dt>Inferred frequency</dt>
              <dd>{timestamp.inferred_frequency ?? 'Unknown'}</dd>

              <dt>Regular intervals</dt>
              <dd>{timestamp.is_regular ? 'Yes' : 'No'}</dd>

              <dt>Chronologically sorted</dt>
              <dd>{timestamp.is_sorted ? 'Yes' : 'No'}</dd>

              <dt>Duplicate timestamps</dt>
              <dd>{timestamp.duplicate_timestamps}</dd>

              <dt>Invalid timestamps</dt>
              <dd>{timestamp.invalid_timestamps}</dd>
            </dl>
          ) : (
            <p className="empty-state">
              No timestamp column was detected.
            </p>
          )}
        </article>
      </section>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2>Variable intelligence</h2>
            <p>Descriptive statistics for every column</p>
          </div>
          <ChartColumn size={20} />
        </div>

        <div className="table-scroll">
          <table className="data-table preview-table">
            <thead>
              <tr>
                {[
                  'Variable', 'Type', 'Unique', 'Missing',
                  'Mean', 'Median', 'Std dev', 'Min', 'Max',
                ].map((label) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {profile.columns.map((column) => (
                <tr key={column.name}>
                  <td><strong>{column.name}</strong></td>
                  <td>
                    <span className="model-tag">
                      {column.dtype}
                    </span>
                  </td>
                  <td>{number(column.unique_count)}</td>
                  <td className={
                    column.missing_count ? 'missing-cell' : ''
                  }>
                    {number(column.missing_count)}
                  </td>
                  <td>{number(column.mean)}</td>
                  <td>{number(column.median)}</td>
                  <td>{number(column.standard_deviation)}</td>
                  <td>{number(column.minimum)}</td>
                  <td>{number(column.maximum)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </>
  )
}
