import { escapeHtml } from './reporting'

export interface ReportChart {
  timestamps: string[]
  predictions: number[]
  actual?: (number | null)[]
}

export function buildForecastChart(
  chart: ReportChart,
): string {
  const count = chart.predictions.length

  const values = [
    ...chart.predictions,
    ...(chart.actual ?? []),
  ].filter(
    (value): value is number =>
      typeof value === 'number' && Number.isFinite(value),
  )

  if (!count || !values.length) {
    return '<p>Forecast visualization is unavailable.</p>'
  }

  const width = 760
  const height = 300
  const left = 76
  const right = 22
  const top = 24
  const bottom = 48

  const plotWidth = width - left - right
  const plotHeight = height - top - bottom

  const minimum = Math.min(...values)
  const maximum = Math.max(...values)

  const padding = maximum === minimum
    ? Math.max(Math.abs(maximum) * 0.05, 1)
    : (maximum - minimum) * 0.08

  const low = minimum - padding
  const high = maximum + padding

  const x = (index: number) =>
    left + index / Math.max(count - 1, 1) * plotWidth

  const y = (value: number) =>
    top + (high - value) / (high - low) * plotHeight

  function line(
    series: (number | null)[],
    color: string,
    dashed = false,
  ) {
    let started = false
    const segments: string[] = []
    const points: string[] = []

    series.slice(0, count).forEach((value, index) => {
      if (value == null || !Number.isFinite(value)) {
        started = false
        return
      }

      const px = x(index).toFixed(2)
      const py = y(value).toFixed(2)

      segments.push(
        `${started ? 'L' : 'M'} ${px} ${py}`,
      )

      if (count <= 40) {
        points.push(
          `<circle cx="${px}" cy="${py}" r="2" fill="${color}"/>`,
        )
      }

      started = true
    })

    return `
      <path
        d="${segments.join(' ')}"
        fill="none"
        stroke="${color}"
        stroke-width="2"
        ${dashed ? 'stroke-dasharray="6 4"' : ''}
      />
      ${points.join('')}
    `
  }

  const grid = Array.from({ length: 5 }, (_, index) => {
    const value = low + (high - low) * index / 4
    const position = y(value)

    return `
      <line
        x1="${left}" y1="${position}"
        x2="${width - right}" y2="${position}"
        stroke="#dce5ed"
      />
      <text
        x="${left - 10}" y="${position + 4}"
        text-anchor="end"
        font-size="11" fill="#475569"
      >${escapeHtml(value.toLocaleString('en-US', {
        maximumFractionDigits: 2,
      }))}</text>
    `
  }).join('')

  const indices = [...new Set(
    [0, Math.floor((count - 1) / 2), count - 1],
  )]

  const labels = indices.map((index) => {
    const timestamp = chart.timestamps[index] ?? String(index + 1)

    const date = new Date(timestamp)

    const label = Number.isFinite(date.getTime()) &&
      timestamp.includes('-')
      ? date.toISOString().slice(0, 16).replace('T', ' ')
      : timestamp

    const anchor = index === 0
      ? 'start'
      : index === count - 1
        ? 'end'
        : 'middle'

    return `
      <text
        x="${x(index)}"
        y="${height - 15}"
        text-anchor="${anchor}"
        font-size="10"
        fill="#475569"
      >${escapeHtml(label)}</text>
    `
  }).join('')

  return `
    <figure class="report-chart">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 ${width} ${height}"
        role="img"
        aria-label="Forecast prediction chart"
      >
        ${grid}
        ${chart.actual
          ? line(chart.actual, '#0891b2')
          : ''}
        ${line(chart.predictions, '#7c3aed', true)}
        ${labels}
      </svg>

      <figcaption>
        ${chart.actual
          ? '<span style="color:#0891b2">— Actual holdout</span> · '
          : ''}
        <span style="color:#7c3aed">– – Forecast</span>
        <br>
        ${count} forecast observations.
        Date-time labels use UTC where applicable.
      </figcaption>
    </figure>
  `
}
