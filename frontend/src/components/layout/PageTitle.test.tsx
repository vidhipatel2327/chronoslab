import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PageTitle } from './PageTitle'

describe('PageTitle', () => {
  it.each([
    ['/', 'Overview'],
    ['/datasets', 'Data Explorer'],
    ['/forecasting', 'Forecast Studio'],
    ['/anomalies', 'Anomaly Intelligence'],
    ['/backtesting', 'Backtesting Lab'],
    ['/explainability', 'Explainable AI'],
    ['/scenarios', 'Scenario Simulator'],
    ['/experiments', 'Experiment History'],
    ['/registry', 'Model Registry'],
    ['/unknown', 'Page not found'],
  ])('sets the browser title for %s', (route, title) => {
    render(
      <MemoryRouter initialEntries={[route]}>
        <PageTitle />
      </MemoryRouter>,
    )

    expect(document.title).toBe(
      `${title} | ChronosLab`,
    )
  })
})
