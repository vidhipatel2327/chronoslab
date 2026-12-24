import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ErrorBoundary } from './components/feedback/ErrorBoundary'
import { ConnectionNotice } from './components/feedback/ConnectionNotice'
import { NotFound } from './components/feedback/NotFound'
import { PageTitle } from './components/layout/PageTitle'

import { Sidebar } from './components/layout/Sidebar'
import { Header } from './components/layout/Header'
import { Dashboard } from './features/dashboard/Dashboard'

















import { HelpCenter } from './features/help/HelpCenter'

import './styles/help.css'
import './App.css'
import './styles/workspaces.css'
import './styles/reliability.css'
import './styles/reporting.css'

const DataExplorer = lazy(() =>
  import('./features/datasets/DataExplorer').then((module) => ({
    default: module.DataExplorer,
  })),
)

const ForecastStudio = lazy(() =>
  import('./features/forecasting/ForecastStudio').then((module) => ({
    default: module.ForecastStudio,
  })),
)

const AnomalyIntelligence = lazy(() =>
  import('./features/anomaly/AnomalyIntelligence').then((module) => ({
    default: module.AnomalyIntelligence,
  })),
)

const BacktestingLab = lazy(() =>
  import('./features/backtesting/BacktestingLab').then((module) => ({
    default: module.BacktestingLab,
  })),
)

const ExplainableAI = lazy(() =>
  import('./features/explainability/ExplainableAI').then((module) => ({
    default: module.ExplainableAI,
  })),
)

const ScenarioSimulator = lazy(() =>
  import('./features/scenarios/ScenarioSimulator').then((module) => ({
    default: module.ScenarioSimulator,
  })),
)

const ExperimentHistory = lazy(() =>
  import('./features/experiments/ExperimentHistory').then((module) => ({
    default: module.ExperimentHistory,
  })),
)

const ModelRegistry = lazy(() =>
  import('./features/registry/ModelRegistry').then((module) => ({
    default: module.ModelRegistry,
  })),
)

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

            <Suspense
              fallback={
                <div className="workspace workspace-loading" role="status">
                  <div className="workspace-loading-indicator" />
                  <h2>Loading workspace</h2>
                  <p>Preparing your analytical environment...</p>
                </div>
              }
            >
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
            </Suspense>

            <HelpCenter />
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
    </ErrorBoundary>
  )
}
