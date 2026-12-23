import type { ForecastRequest } from './forecasting'

export interface ForecastReportContext {
  datasetName: string
  datasetFilename: string
  datasetHash: string
  datasetRows: number
  submittedAt: string
  request: ForecastRequest
}
