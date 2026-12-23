import { lazy, Suspense } from 'react'
import type { Data, Layout } from 'plotly.js'

const Plot = lazy(() => import('react-plotly.js'))

interface ScientificChartProps {
  data: Data[]
  layout?: Partial<Layout>
  height?: number
}

export function ScientificChart({
  data,
  layout,
  height = 320,
}: ScientificChartProps) {
  return (
    <Suspense
      fallback={
        <div className="empty-state" role="status" style={{ height }}>
          Loading scientific visualization…
        </div>
      }
    >
      <Plot
        data={data}
        layout={{
          autosize: true,
          height,
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: {
            family: 'Inter, sans-serif',
            color: '#93a4ba',
            size: 11,
          },
          margin: {
            l: 60,
            r: 25,
            t: 25,
            b: 55,
          },
          xaxis: {
            gridcolor: '#223044',
            zerolinecolor: '#344459',
            automargin: true,
          },
          yaxis: {
            gridcolor: '#223044',
            zerolinecolor: '#344459',
            automargin: true,
          },
          legend: {
            orientation: 'h',
            y: 1.12,
          },
          hoverlabel: {
            bgcolor: '#152131',
            bordercolor: '#344459',
            font: { color: '#e8eef7' },
          },
          ...layout,
        }}
        config={{
          responsive: true,
          displaylogo: false,
          scrollZoom: true,
          modeBarButtonsToRemove: [
            'lasso2d',
            'select2d',
          ],
          toImageButtonOptions: {
            format: 'png',
            filename: 'chronoslab-chart',
            scale: 2,
          },
        }}
        useResizeHandler
        style={{
          width: '100%',
          height,
        }}
      />
    </Suspense>
  )
}
