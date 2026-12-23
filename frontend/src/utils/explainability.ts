import type {
  LocalExplanation,
} from '../types/explainability'

export function formatExplanationValue(
  value: number | null | undefined,
  digits = 3,
): string {
  if (value == null || !Number.isFinite(value)) {
    return '—'
  }

  if (value !== 0 && Math.abs(value) < 0.001) {
    return value.toExponential(3)
  }

  return value.toLocaleString(undefined, {
    maximumFractionDigits: digits,
  })
}

export function signedValue(
  value: number,
  digits = 3,
): string {
  return `${value > 0 ? '+' : ''}${formatExplanationValue(
    value,
    digits,
  )}`
}

export function rankContributions(
  explanation: LocalExplanation,
) {
  return [...explanation.contributions].sort(
    (a, b) =>
      Math.abs(b.contribution) -
      Math.abs(a.contribution),
  )
}

export function createWaterfall(
  explanation: LocalExplanation,
  limit = 10,
) {
  const ranked = rankContributions(explanation)

  const visible = ranked.slice(0, limit)
  const remaining = ranked.slice(limit)

  const labels = ['Base value']
  const values = [explanation.base_value]

  const measures: (
    'absolute' | 'relative' | 'total'
  )[] = ['absolute']

  for (const item of visible) {
    labels.push(item.feature)
    values.push(item.contribution)
    measures.push('relative')
  }

  if (remaining.length > 0) {
    labels.push(
      `Other ${remaining.length} features`,
    )

    values.push(
      remaining.reduce(
        (sum, item) => sum + item.contribution,
        0,
      ),
    )

    measures.push('relative')
  }

  labels.push('Prediction')
  values.push(0)
  measures.push('total')

  return {
    labels,
    values,
    measures,
  }
}

export function exportExplanationCsv(
  filename: string,
  rows: unknown[][],
) {
  const csv = rows.map((row) =>
    row.map((value) => {
      let text = String(value ?? '')

      if (
        typeof value === 'string' &&
        /^[=+\-@\t\r\n]/.test(text)
      ) {
        text = "'" + text
      }

      return '"' +
        text.replaceAll('"', '""') +
        '"'
    }).join(','),
  ).join('\n')

  const url = URL.createObjectURL(
    new Blob(
      [csv],
      { type: 'text/csv;charset=utf-8' },
    ),
  )

  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename
  anchor.click()

  setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  )
}

export function defaultExplanationConfig() {
  return {
    background_size: 32,
    sample_size: 20,
    permutation_repeats: 5,
    random_seed: 42,
  }
}
