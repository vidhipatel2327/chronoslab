import { useState } from 'react'
import {
  Database,
  ChartNoAxesCombined,
  Table2,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { DatasetLibrary } from './DatasetLibrary'
import { DatasetUploadGuide } from './DatasetUploadGuide'
import { DataPreview } from './DataPreview'
import { ProfilePanel } from './ProfilePanel'
import { DatasetCharts } from './DatasetCharts'

import { useDatasetProfile } from '../../hooks/useDatasets'
import { useWorkspace } from '../../stores/workspace'
import { getErrorMessage } from '../../api/client'

type Tab = 'profile' | 'preview' | 'charts'

const tabs = [
  {
    id: 'profile' as const,
    label: 'Statistical profile',
    icon: ShieldCheck,
  },
  {
    id: 'preview' as const,
    label: 'Data preview',
    icon: Table2,
  },
  {
    id: 'charts' as const,
    label: 'Visual analytics',
    icon: ChartNoAxesCombined,
  },
]

export function DataExplorer() {
  const [tab, setTab] = useState<Tab>('profile')

  const datasetId = useWorkspace((state) => state.datasetId)

  const setTimestamp = useWorkspace(
    (state) => state.setTimestampColumn,
  )

  const setTarget = useWorkspace(
    (state) => state.setTargetColumn,
  )

  const setFrequency = useWorkspace(
    (state) => state.setFrequency,
  )

  const profile = useDatasetProfile(datasetId)

  function prepareForecast() {
    if (!profile.data) return

    setTimestamp(
      profile.data.timestamp?.column ?? '',
    )

    setTarget(
      profile.data.numeric_columns[0] ?? '',
    )

    setFrequency(
      profile.data.timestamp?.inferred_frequency ?? '',
    )
  }

  return (
    <div className="workspace">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            WORKSPACE / DATA INTELLIGENCE
          </div>
          <h1>Data Explorer</h1>
          <p>
            Ingest, inspect and understand your time-series datasets.
          </p>
        </div>

        {profile.data?.numeric_columns.length &&
        profile.data.timestamp ? (
          <Link
            to="/forecasting"
            className="primary-button"
            onClick={prepareForecast}
          >
            Open Forecast Studio
            <ArrowUpRight size={16} />
          </Link>
        ) : null}
      </div>

      <DatasetUploadGuide />

      <div className="explorer-layout">
        <DatasetLibrary />

        <section className="explorer-content">
          {!datasetId && (
            <article className="panel explorer-empty">
              <Database size={44} />
              <h2>Select a dataset</h2>
              <p>
                Upload a dataset or select an existing one
                to unlock statistical profiling, visual analytics
                and time-series intelligence.
              </p>
            </article>
          )}

          {datasetId && profile.isPending && (
            <article className="panel empty-state">
              Calculating dataset intelligence…
            </article>
          )}

          {profile.isError && (
            <div className="error-banner">
              {getErrorMessage(profile.error)}
            </div>
          )}

          {datasetId && profile.data && (
            <>
              <div className="selected-dataset-header">
                <Database size={20} />
                <div>
                  <h2>{profile.data.dataset_name}</h2>
                  <p>
                    {profile.data.row_count.toLocaleString()} observations
                    {' · '}{profile.data.column_count} variables
                  </p>
                </div>
              </div>

              <div className="workspace-tabs">
                {tabs.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    className={`workspace-tab ${
                      tab === id ? 'active' : ''
                    }`}
                    aria-pressed={tab === id}
                    onClick={() => setTab(id)}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'profile' && (
                <ProfilePanel profile={profile.data} />
              )}

              {tab === 'preview' && (
                <DataPreview
                  key={datasetId}
                  datasetId={datasetId}
                />
              )}

              {tab === 'charts' && (
                <DatasetCharts
                  key={datasetId}
                  datasetId={datasetId}
                  profile={profile.data}
                />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
