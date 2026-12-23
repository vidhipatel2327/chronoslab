import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ErrorBoundary } from './components/feedback/ErrorBoundary'
import { ConnectionNotice } from './components/feedback/ConnectionNotice'
import { NotFound } from './components/feedback/NotFound'
import { PageTitle } from './components/layout/PageTitle'

import { Sidebar } from './components/layout/Sidebar'
import { Header } from './components/layout/Header'
import { Dashboard } from './features/dashboard/Dashboard'

import { DataExplorer } from './features/datasets/DataExplorer'

import { ForecastStudio } from './features/forecasting/ForecastStudio'

import { AnomalyIntelligence } from './features/anomaly/AnomalyIntelligence'

import { BacktestingLab } from './features/backtesting/BacktestingLab'

import { ExplainableAI } from './features/explainability/ExplainableAI'

import { ScenarioSimulator } from './features/scenarios/ScenarioSimulator'

import { ExperimentHistory } from './features/experiments/ExperimentHistory'

import { ModelRegistry } from './features/registry/ModelRegistry'

import { HelpCenter } from './features/help/HelpCenter'

import './styles/help.css'
import './App.css'
import './styles/workspaces.css'
import './styles/reliability.css'
import './styles/reporting.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
})

export default function App() {
  return (
    <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <PageTitle />
        <div className="app-shell">
          <Sidebar />

          <main className="main-shell">
            <Header />
            <ConnectionNotice />

            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/datasets" element={<DataExplorer />} />
              <Route path="/forecasting" element={<ForecastStudio />} />
              <Route path="/anomalies" element={<AnomalyIntelligence />} />
              <Route path="/backtesting" element={<BacktestingLab />} />
              <Route path="/explainability" element={<ExplainableAI />} />
              <Route path="/scenarios" element={<ScenarioSimulator />} />
              <Route path="/experiments" element={<ExperimentHistory />} />
              <Route path="/registry" element={<ModelRegistry />} />
              <Route path="*" element={<NotFound />} />
            </Routes>

            <HelpCenter />
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
    </ErrorBoundary>
  )
}
