import { describe, expect, it } from 'vitest'

import {
  buildReportHtml,
  escapeHtml,
  reportFilename,
  reportDate,
  reportValue,
} from './reporting'

describe('Analytical reporting', () => {
  it('escapes unsafe HTML characters', () => {
    expect(escapeHtml('<script>')).toBe(
      '&lt;script&gt;',
    )
  })

  it('creates descriptive export filenames', () => {
    expect(reportFilename('Forecast Analysis')).toBe(
      'chronoslab-forecast-analysis',
    )
  })

  it('handles empty report names', () => {
    expect(reportFilename('')).toBe('chronoslab-report')
  })

  it('includes analytical metrics in reports', () => {
    const html = buildReportHtml({
      title: 'Forecast Analysis',
      subtitle: 'Ridge regression',
      sections: [{
        title: 'Evaluation metrics',
        metrics: [
          { label: 'RMSE', value: 4.758 },
        ],
      }],
    }, '2025-01-01T00:00:00Z')

    expect(html).toContain('Forecast Analysis')
    expect(html).toContain('Ridge regression')
    expect(html).toContain('RMSE')
    expect(html).toContain('4.758')
    expect(html).toContain(reportDate('2025-01-01T00:00:00Z'))
  })

  it('escapes user-controlled report content', () => {
    const html = buildReportHtml({
      title: '<script>alert(1)</script>',
      subtitle: 'Test',
      sections: [],
    })

    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;')
  })

  it('handles unavailable metric values', () => {
    const html = buildReportHtml({
      title: 'Test',
      subtitle: 'Test',
      sections: [{
        title: 'Metrics',
        metrics: [{ label: 'RMSE', value: null }],
      }],
    })

    expect(html).toContain('Unavailable')
  })
})

describe('Professional report formatting', () => {
  it('formats timestamps in UTC', () => {
    expect(
      reportDate('2025-12-08T00:00:00Z'),
    ).toContain('Dec 8, 2025')
  })

  it('formats numerical values', () => {
    expect(reportValue(0.081516125)).toBe('0.0815')
    expect(reportValue(1072)).toBe('1,072')
  })

  it('handles non-finite numerical values', () => {
    expect(reportValue(Number.NaN)).toBe('Unavailable')
    expect(reportValue(Infinity)).toBe('Unavailable')
  })

  it('includes a printable report control', () => {
    const html = buildReportHtml({
      title: 'Forecast',
      subtitle: 'Test',
      sections: [],
    })

    expect(html).toContain('id="report-print"')
    expect(html).toContain('Print / Save PDF')
    expect(html).toContain('.report-toolbar { display: none; }')
  })

  it('includes an embedded forecast visualization', () => {
    const html = buildReportHtml({
      title: 'Forecast',
      subtitle: 'Test',
      sections: [],
      chart: {
        timestamps: ['2025-01-01', '2025-01-02'],
        predictions: [100, 110],
        actual: [98, 112],
      },
    })

    expect(html).toContain('<svg')
    expect(html).toContain('Actual holdout')
    expect(html).toContain('2 forecast observations')
  })

  it('handles empty forecast charts', () => {
    const html = buildReportHtml({
      title: 'Forecast',
      subtitle: 'Test',
      sections: [],
      chart: {
        timestamps: [],
        predictions: [],
      },
    })

    expect(html).toContain(
      'Forecast visualization is unavailable.',
    )
  })

  it('handles constant forecast values', () => {
    const html = buildReportHtml({
      title: 'Forecast',
      subtitle: 'Test',
      sections: [],
      chart: {
        timestamps: ['2025-01-01', '2025-01-02'],
        predictions: [100, 100],
      },
    })

    expect(html).not.toContain('NaN')
    expect(html).not.toContain('Infinity')
  })
})
