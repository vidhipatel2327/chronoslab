import { buildForecastChart } from './reportChart'
import type { ReportChart } from './reportChart'

export interface ReportMetric {
  label: string
  value: string | number | null | undefined
}

export interface ReportSection {
  title: string
  metrics?: ReportMetric[]
  paragraphs?: string[]
}

export interface AnalyticalReport {
  title: string
  subtitle: string
  sections: ReportSection[]
  chart?: ReportChart
}

export function escapeHtml(value: unknown): string {
  return String(value ?? 'Unavailable')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function reportDate(value: string | undefined): string {
  if (!value) return 'Unavailable'

  if (!value.includes('-')) return value

  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) return value

  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  })
}

export function reportValue(value: unknown): string {
  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? value.toLocaleString('en-US', {
          maximumFractionDigits: 4,
        })
      : 'Unavailable'
  }

  return String(value ?? 'Unavailable')
}

export function reportFilename(title: string): string {
  const name = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `chronoslab-${name || 'report'}`
}

export function buildReportHtml(
  report: AnalyticalReport,
  generatedAt = new Date().toISOString(),
): string {
  const sections = report.sections.map((section) => `
    <section>
      <h2>${escapeHtml(section.title)}</h2>

      ${(section.paragraphs ?? []).map(
        (paragraph) => `<p>${escapeHtml(paragraph)}</p>`,
      ).join('')}

      ${section.metrics?.length ? `
        <table>
          <tbody>
            ${section.metrics.map((metric) => `
              <tr>
                <th>${escapeHtml(metric.label)}</th>
                <td>${escapeHtml(reportValue(metric.value))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : ''}
    </section>
  `).join('')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(report.title)} | ChronosLab</title>
<style>
  * { box-sizing: border-box; }
  body {
    max-width: 850px;
    margin: 40px auto;
    padding: 24px;
    font-family: Arial, sans-serif;
    color: #172b40;
    font-size: 13px;
    line-height: 1.7;
  }
  header {
    border-bottom: 3px solid #0891b2;
    padding-bottom: 24px;
    margin-bottom: 30px;
  }
  .brand {
    font-size: 12px;
    letter-spacing: 3px;
    color: #087e9b;
    font-weight: bold;
  }
  h1 { font-size: 30px; margin-bottom: 8px; }
  h2 {
    font-size: 18px;
    color: #164e63;
    border-bottom: 1px solid #d9e2ea;
    padding-bottom: 8px;
  }
  section { margin: 28px 0; }
  table { border-collapse: collapse; width: 100%; }
  th, td {
    text-align: left;
    padding: 10px;
    border-bottom: 1px solid #d9e2ea;
    overflow-wrap: anywhere;
  }
  th { width: 48%; background: #f1f5f9; }
  tr { break-inside: avoid; }
  h2 { break-after: avoid; }
  footer {
    border-top: 1px solid #d9e2ea;
    margin-top: 40px;
    padding-top: 16px;
    font-size: 11px;
    color: #64748b;
  }
  .report-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 22px;
  }

  .report-toolbar button {
    border: 0;
    border-radius: 6px;
    background: #164e63;
    color: white;
    padding: 12px 18px;
    cursor: pointer;
    font-size: 13px;
    font-weight: bold;
  }

  .report-chart {
    margin: 15px 0;
    break-inside: avoid;
  }

  .report-chart svg {
    width: 100%;
    height: auto;
  }

  .report-chart figcaption {
    text-align: center;
    color: #475569;
    font-size: 11px;
  }

  @page { margin: 18mm; }
  @media print {
    .report-toolbar { display: none; }
    * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    body { margin: 0; padding: 0; max-width: none; }
  }
</style>
</head>
<body>
<div class="report-toolbar">
  <button type="button" id="report-print">
    Print / Save PDF
  </button>
</div>
<header>
  <div class="brand">CHRONOSLAB / ANALYTICAL REPORT</div>
  <h1>${escapeHtml(report.title)}</h1>
  <p>${escapeHtml(report.subtitle)}</p>
  <small>Generated: ${escapeHtml(reportDate(generatedAt))}</small>
</header>
${report.chart ? `
<section>
  <h2>Forecast visualization</h2>
  ${buildForecastChart(report.chart)}
</section>
` : ''}
${sections}
<footer>
  ChronosLab Intelligence Workstation.
  Analytical results require appropriate independent validation.
</footer>
<script>
  document.getElementById('report-print')
    .addEventListener('click', function () {
      window.focus();
      window.print();
    });
</script>
</body>
</html>`
}
