import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  HELP_ARTICLES,
  GLOSSARY,
} from './helpContent'

describe('ChronosLab help knowledge base', () => {
  it('contains unique article identifiers', () => {
    const ids = HELP_ARTICLES.map((article) => article.id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('provides instructions for every article', () => {
    for (const article of HELP_ARTICLES) {
      expect(article.title.trim().length).toBeGreaterThan(0)
      expect(article.steps.length).toBeGreaterThan(0)
    }
  })

  it.each([
    '/',
    '/datasets',
    '/forecasting',
    '/anomalies',
    '/backtesting',
    '/explainability',
    '/scenarios',
    '/experiments',
    '/registry',
  ])('provides guidance for %s', (route) => {
    expect(
      HELP_ARTICLES.some(
        (article) => article.route === route,
      ),
    ).toBe(true)
  })

  it.each([
    'RMSE',
    'MAE',
    'SHAP',
    'Forecast horizon',
    'Seasonal period',
    'Backtesting',
  ])('explains %s', (term) => {
    expect(GLOSSARY[term]?.length).toBeGreaterThan(10)
  })
})
