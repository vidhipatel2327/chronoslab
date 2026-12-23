import type { AnalyticalReport } from './reporting'

import {
  reportDate,
  reportValue,
  reportFilename,
} from './reporting'

export async function downloadReportPdf(
  report: AnalyticalReport,
): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  })

  const pageWidth = 210
  const pageHeight = 297
  const margin = 16
  const contentWidth = pageWidth - margin * 2

  let y = 20

  doc.setProperties({
    title: report.title,
    subject: report.subtitle,
    author: 'ChronosLab',
    creator: 'ChronosLab Intelligence Workstation',
  })

  function ensureSpace(height: number) {
    if (y + height > pageHeight - 20) {
      doc.addPage()
      y = 20
    }
  }

  function paragraph(value: string) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(51, 65, 85)

    const lines: string[] = doc.splitTextToSize(
      value,
      contentWidth,
    )

    for (const line of lines) {
      ensureSpace(5)
      doc.text(line, margin, y)
      y += 4.8
    }

    y += 3
  }

  function heading(value: string) {
    ensureSpace(22)

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(22, 78, 99)
    doc.text(value, margin, y)

    y += 4

    doc.setDrawColor(215, 225, 235)
    doc.setLineWidth(0.3)
    doc.line(margin, y, pageWidth - margin, y)

    y += 7
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(8, 126, 155)

  doc.text(
    'CHRONOSLAB / ANALYTICAL REPORT',
    margin,
    y,
  )

  y += 13

  doc.setFontSize(25)
  doc.setTextColor(23, 43, 64)

  const titleLines: string[] = doc.splitTextToSize(
    report.title,
    contentWidth,
  )

  doc.text(titleLines, margin, y)
  y += titleLines.length * 10

  paragraph(report.subtitle)

  paragraph(
    `Generated: ${reportDate(new Date().toISOString())}`,
  )

  doc.setDrawColor(8, 145, 178)
  doc.setLineWidth(0.8)
  doc.line(margin, y, pageWidth - margin, y)

  y += 12

  const chart = report.chart

  if (chart && chart.predictions.length > 0) {
    const values = [
      ...chart.predictions,
      ...(chart.actual ?? []),
    ].filter(
      (value): value is number =>
        typeof value === 'number' &&
        Number.isFinite(value),
    )

    if (values.length > 0) {
      ensureSpace(90)
      heading('Forecast visualization')

      const left = margin + 20
      const top = y + 4
      const width = contentWidth - 24
      const height = 52

      const minimum = Math.min(...values)
      const maximum = Math.max(...values)

      const padding = maximum === minimum
        ? Math.max(Math.abs(maximum) * 0.05, 1)
        : (maximum - minimum) * 0.08

      const low = minimum - padding
      const high = maximum + padding

      const count = chart.predictions.length

      const x = (index: number) =>
        left + index / Math.max(count - 1, 1) * width

      const py = (value: number) =>
        top + (high - value) / (high - low) * height

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(71, 85, 105)

      for (let index = 0; index < 5; index++) {
        const value = low + (high - low) * index / 4
        const position = py(value)

        doc.setDrawColor(220, 229, 237)
        doc.setLineWidth(0.2)

        doc.line(
          left,
          position,
          left + width,
          position,
        )

        doc.text(
          value.toLocaleString('en-US', {
            maximumFractionDigits: 1,
          }),
          left - 3,
          position + 1,
          { align: 'right' },
        )
      }

      function drawSeries(
        series: (number | null)[],
        color: [number, number, number],
        dashed = false,
      ) {
        doc.setDrawColor(...color)
        doc.setLineWidth(0.6)

        doc.setLineDashPattern(
          dashed ? [2, 1] : [],
          0,
        )

        let previous: number | null = null

        series.slice(0, count).forEach(
          (value, index) => {
            if (
              value === null ||
              !Number.isFinite(value)
            ) {
              previous = null
              return
            }

            if (previous !== null) {
              doc.line(
                x(index - 1),
                py(previous),
                x(index),
                py(value),
              )
            }

            if (count <= 40) {
              doc.setFillColor(...color)
              doc.circle(
                x(index),
                py(value),
                0.55,
                'F',
              )
            }

            previous = value
          },
        )

        doc.setLineDashPattern([], 0)
      }

      if (chart.actual) {
        drawSeries(chart.actual, [8, 145, 178])
      }

      drawSeries(
        chart.predictions,
        [124, 58, 237],
        true,
      )

      const indices = [...new Set([
        0,
        Math.floor((count - 1) / 2),
        count - 1,
      ])]

      doc.setFontSize(7)
      doc.setTextColor(71, 85, 105)

      for (const index of indices) {
        const timestamp =
          chart.timestamps[index] ?? String(index + 1)

        const label = timestamp
          .replace('T', ' ')
          .slice(0, 16)

        doc.text(
          label,
          x(index),
          top + height + 5,
          {
            align: index === 0
              ? 'left'
              : index === count - 1
                ? 'right'
                : 'center',
          },
        )
      }

      y = top + height + 13

      if (chart.actual) {
        doc.setDrawColor(8, 145, 178)
        doc.setLineWidth(0.7)
        doc.line(margin, y, margin + 8, y)

        doc.setTextColor(8, 145, 178)
        doc.text('Actual holdout', margin + 11, y + 1)
      }

      doc.setDrawColor(124, 58, 237)
      doc.setLineDashPattern([2, 1], 0)

      doc.line(
        margin + 60,
        y,
        margin + 68,
        y,
      )

      doc.setLineDashPattern([], 0)
      doc.setTextColor(124, 58, 237)

      doc.text(
        'Forecast',
        margin + 71,
        y + 1,
      )

      y += 9

      paragraph(`${count} forecast observations.`)
    }
  }

  for (const section of report.sections) {
    heading(section.title)

    for (const value of section.paragraphs ?? []) {
      paragraph(value)
    }

    if (section.metrics?.length) {
      let finalY = y

      autoTable(doc, {
        startY: y,

        margin: {
          top: 20,
          bottom: 20,
          left: margin,
          right: margin,
        },

        body: section.metrics.map((metric) => [
          metric.label,
          reportValue(metric.value),
        ]),

        theme: 'plain',

        styles: {
          font: 'helvetica',
          fontSize: 9,
          cellPadding: 3,
          overflow: 'linebreak',
          textColor: [23, 43, 64],
          lineColor: [215, 225, 235],
          lineWidth: 0.15,
          valign: 'middle',
        },

        columnStyles: {
          0: {
            cellWidth: 65,
            fontStyle: 'bold',
            fillColor: [241, 245, 249],
          },
          1: {
            cellWidth: contentWidth - 65,
          },
        },

        rowPageBreak: 'avoid',

        didDrawPage: (data) => {
          finalY = data.cursor?.y ?? finalY
        },
      })

      y = finalY + 10
    }
  }

  const totalPages = doc.getNumberOfPages()

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page)

    doc.setDrawColor(215, 225, 235)
    doc.setLineWidth(0.3)

    doc.line(
      margin,
      pageHeight - 15,
      pageWidth - margin,
      pageHeight - 15,
    )

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)

    doc.text(
      'ChronosLab | Independent validation recommended',
      margin,
      pageHeight - 10,
    )

    doc.text(
      `${page} / ${totalPages}`,
      pageWidth - margin,
      pageHeight - 10,
      { align: 'right' },
    )
  }

  doc.save(`${reportFilename(report.title)}.pdf`)
}
