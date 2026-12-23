import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const TITLES: Record<string, string> = {
  '/': 'Overview',
  '/datasets': 'Data Explorer',
  '/forecasting': 'Forecast Studio',
  '/anomalies': 'Anomaly Intelligence',
  '/backtesting': 'Backtesting Lab',
  '/explainability': 'Explainable AI',
  '/scenarios': 'Scenario Simulator',
  '/experiments': 'Experiment History',
  '/registry': 'Model Registry',
}

export function PageTitle() {
  const { pathname } = useLocation()

  useEffect(() => {
    const title = TITLES[pathname] ?? 'Page not found'
    document.title = `${title} | ChronosLab`
  }, [pathname])

  return null
}
