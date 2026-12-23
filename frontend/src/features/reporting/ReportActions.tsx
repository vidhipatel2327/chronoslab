import { downloadReportPdf } from '../../utils/reportPdf'
import { useState } from 'react'
import { FileText, Download } from 'lucide-react'

import {
  buildReportHtml,
  reportFilename,
} from '../../utils/reporting'

import type { AnalyticalReport } from '../../utils/reporting'

import { downloadExperimentFile } from '../../utils/experiments'

export function ReportActions({
  report,
  result,
}: {
  report: AnalyticalReport
  result: unknown
}) {
  const [error, setError] = useState('')

  const [generatingPdf, setGeneratingPdf] =
    useState(false)

  async function exportPdf() {
    setError('')
    setGeneratingPdf(true)

    try {
      await downloadReportPdf(report)
    } catch {
      setError(
        'PDF generation failed. Try downloading the HTML report instead.',
      )
    } finally {
      setGeneratingPdf(false)
    }
  }


  function openReport() {
    setError('')

    const html = buildReportHtml(report)

    const blob = new Blob(
      [html],
      { type: 'text/html;charset=utf-8' },
    )

    const url = URL.createObjectURL(blob)

    const preview = window.open(url, '_blank')

    if (!preview) {
      URL.revokeObjectURL(url)

      setError(
        'The browser blocked the report window. Allow pop-ups or download the HTML report instead.',
      )
      return
    }

    preview.opener = null

    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 60000)
  }

  function exportHtml() {
    downloadExperimentFile(
      `${reportFilename(report.title)}.html`,
      buildReportHtml(report),
      'text/html;charset=utf-8',
    )
  }

  function exportJson() {
    downloadExperimentFile(
      `${reportFilename(report.title)}.json`,
      JSON.stringify(result, null, 2),
      'application/json',
    )
  }

  return (
    <section className="panel report-actions">
      <div>
        <div className="eyebrow">REPORTING &amp; EXPORTS</div>

        <h2>Save your analysis</h2>

        <p>
          Download a professional PDF, preview your report,
          or export the complete analytical result.
        </p>
      </div>

      <div className="report-action-buttons">
        <button
          type="button"
          className="primary-button"
          disabled={generatingPdf}
          onClick={() => void exportPdf()}
        >
          <Download size={16} />
          {generatingPdf
            ? 'Generating PDF...'
            : 'Download PDF'}
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={openReport}
        >
          <FileText size={16} />
          Preview report
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={exportJson}
        >
          <Download size={16} />
          Export JSON
        </button>

        <button
          type="button"
          className="secondary-button"
          onClick={exportHtml}
        >
          <Download size={16} />
          Download HTML
        </button>
      </div>

      <p className="resource-detail">
        PDF reports are generated locally without requiring
        the browser's print dialog.
      </p>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
    </section>
  )
}
