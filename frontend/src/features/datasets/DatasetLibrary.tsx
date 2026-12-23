import { useState } from 'react'
import {
  Database,
  FileSpreadsheet,
  Trash2,
  Download,
  CheckCircle2,
} from 'lucide-react'

import {
  useDatasets,
  useImportSample,
  useDeleteDataset,
} from '../../hooks/useDatasets'

import { getErrorMessage } from '../../api/client'
import { useWorkspace } from '../../stores/workspace'

export function DatasetLibrary() {
  const [error, setError] = useState('')

  const datasets = useDatasets()
  const importSample = useImportSample()
  const remove = useDeleteDataset()

  const selectedId = useWorkspace((state) => state.datasetId)
  const selectDataset = useWorkspace((state) => state.selectDataset)

  const busy =
    importSample.isPending ||
    remove.isPending

  async function loadSample() {
    setError('')

    const existing = datasets.data?.find(
      (item) => item.name === 'energy_consumption.csv',
    )

    if (existing) {
      selectDataset(existing.id)
      return
    }

    try {
      const dataset = await importSample.mutateAsync()
      selectDataset(dataset.id)
    } catch (error) {
      setError(getErrorMessage(error))
    }
  }

  async function deleteDataset(id: string, name: string) {
    const confirmed = window.confirm(
      `Delete the registered copy of "${name}"? ` +
      'Your original source file will not be deleted.',
    )

    if (!confirmed) return

    setError('')

    try {
      await remove.mutateAsync(id)

      if (selectedId === id) {
        selectDataset(null)
      }
    } catch (error) {
      setError(getErrorMessage(error))
    }
  }

  return (
    <article className="panel dataset-library">
      <div className="panel-heading">
        <div>
          <h2>Dataset library</h2>
          <p>Manage local analytical datasets</p>
        </div>
        <Database size={20} />
      </div>

      <button
        className="secondary-button sample-button"
        disabled={busy}
        onClick={() => void loadSample()}
      >
        <Download size={16} />
        {importSample.isPending
          ? 'Importing sample…'
          : 'Load energy demonstration'}
      </button>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      <div className="library-heading">
        <span>REGISTERED DATASETS</span>
        <strong>{datasets.data?.length ?? 0}</strong>
      </div>

      <div className="dataset-list">
        {datasets.data?.map((dataset) => (
          <div
            key={dataset.id}
            className={`dataset-item ${
              selectedId === dataset.id ? 'selected' : ''
            }`}
          >
            <button
              className="dataset-select"
              onClick={() => selectDataset(dataset.id)}
            >
              <FileSpreadsheet size={19} />

              <span>
                <strong>{dataset.name}</strong>
                <small>
                  {dataset.rows.toLocaleString()} rows ·
                  {' '}{dataset.columns} columns
                </small>
              </span>

              {selectedId === dataset.id && (
                <CheckCircle2 size={16} />
              )}
            </button>

            <button
              className="icon-button danger-button"
              title={`Delete ${dataset.name}`}
              aria-label={`Delete ${dataset.name}`}
              disabled={busy}
              onClick={() =>
                void deleteDataset(dataset.id, dataset.name)
              }
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}

        {datasets.isPending && (
          <p className="empty-state">Loading datasets…</p>
        )}

        {datasets.isError && (
          <p className="error-banner">
            {getErrorMessage(datasets.error)}
          </p>
        )}

        {datasets.isSuccess && !datasets.data.length && (
          <p className="empty-state">
            Upload a dataset to begin.
          </p>
        )}
      </div>
    </article>
  )
}
