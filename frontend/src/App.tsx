import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Construction } from 'lucide-react'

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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
})

function PendingWorkspace({ title }: { title: string }) {
  return (
    <div className="workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">CHRONOSLAB / WORKSPACE</div>
          <h1>{title}</h1>
          <p>Analytical workspace</p>
        </div>
      </div>

      <article className="panel pending-workspace">
        <Construction size={36} />
        <h2>Workspace under development</h2>
        <p>
          This interface will be connected to the existing
          Python analytical engine in the next development stages.
        </p>
      </article>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="app-shell">
          <Sidebar />

          <main className="main-shell">
            <Header />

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
              <Route path="*" element={<PendingWorkspace title="Workspace not found" />} />
            </Routes>

            <HelpCenter />
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
