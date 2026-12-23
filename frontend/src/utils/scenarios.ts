import type {
  ScenarioConfig,
  ScenarioOperation,
} from '../types/scenarios'

export const scenarioColors = [
  '#34d399',
  '#fb7185',
  '#a78bfa',
  '#fbbf24',
  '#60a5fa',
  '#f472b6',
  '#2dd4bf',
  '#fb923c',
]

export function defaultScenarios(): ScenarioConfig[] {
  return [
    {
      name: 'Demand increase',
      operation: 'percentage',
      magnitude: 10,
      affected_observations: 24,
    },
    {
      name: 'Demand decrease',
      operation: 'percentage',
      magnitude: -10,
      affected_observations: 24,
    },
    {
      name: 'Sudden spike',
      operation: 'absolute',
      magnitude: 50,
      affected_observations: 6,
    },
    {
      name: 'Fixed demand',
      operation: 'replace',
      magnitude: 300,
      affected_observations: 12,
    },
  ]
}

export function operationLabel(
  operation: ScenarioOperation,
): string {
  const labels = {
    percentage: 'Percentage change',
    absolute: 'Absolute change',
    replace: 'Replacement value',
  }

  return labels[operation]
}

export function describeScenario(
  scenario: ScenarioConfig,
): string {
  const magnitude = scenario.magnitude

  const signed =
    `${magnitude > 0 ? '+' : ''}${magnitude}`

  if (scenario.operation === 'percentage') {
    return `${signed}% across the last ${
      scenario.affected_observations
    } observations`
  }

  if (scenario.operation === 'absolute') {
    return `${signed} units across the last ${
      scenario.affected_observations
    } observations`
  }

  return `Replace the last ${
    scenario.affected_observations
  } observations with ${magnitude}`
}

export function mean(values: number[]): number {
  if (!values.length) return 0

  return values.reduce(
    (sum, value) => sum + value,
    0,
  ) / values.length
}

export function validateScenarios(
  scenarios: ScenarioConfig[],
  available: number,
): string | null {
  if (
    scenarios.length < 1 ||
    scenarios.length > 20
  ) {
    return 'Configure between 1 and 20 scenarios.'
  }

  const names = new Set<string>()

  for (const scenario of scenarios) {
    const name = scenario.name.trim()

    if (!name || name.length > 100) {
      return 'Scenario names must contain 1–100 characters.'
    }

    const normalized = name.toLowerCase()

    if (names.has(normalized)) {
      return 'Scenario names must be unique.'
    }

    names.add(normalized)

    if (!Number.isFinite(scenario.magnitude)) {
      return `Invalid magnitude for ${name}.`
    }

    if (
      !Number.isInteger(
        scenario.affected_observations,
      ) ||
      scenario.affected_observations < 1 ||
      scenario.affected_observations > 10000 ||
      scenario.affected_observations > available
    ) {
      return `Invalid observation window for ${name}.`
    }
  }

  return null
}

export function parseSensitivityLevels(
  input: string,
): number[] {
  const parts = input.split(',').map(
    (value) => value.trim(),
  )

  if (parts.some((value) => !value)) {
    throw new Error(
      'Enter comma-separated percentage changes.',
    )
  }

  const values = parts.map(Number)

  if (
    values.length < 1 ||
    values.length > 20 ||
    values.some(
      (value) => !Number.isFinite(value),
    )
  ) {
    throw new Error(
      'Enter between 1 and 20 finite percentage changes.',
    )
  }

  return [...new Set(values)].sort(
    (a, b) => a - b,
  )
}
