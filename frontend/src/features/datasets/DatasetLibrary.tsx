import { useRef, useState } from 'react'
import {
  UploadCloud,
  Database,
  FileSpreadsheet,
  Trash2,
  Download,
  LoaderCircle,
  CheckCircle2,
} from 'lucide-react'

import {
  useDatasets,
  useUploadDataset,
  useImportSample,
  useDeleteDataset,
} from '../../hooks/useDatasets'

import { getErrorMessage } from '../../api/client'
import { useWorkspace } from '../../stores/workspace'

export function DatasetLibrary() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const datasets = useDatasets()
  const upload = useUploadDataset()
  const importSample = useImportSample()
  const remove = useDeleteDataset()

  const selectedId = useWorkspace((state) => state.datasetId)
  const selectDataset = useWorkspace((state) => state.selectDataset)

  const busy =
    upload.isPending ||
    importSample.isPending ||
    remove.isPending

  async function uploadFile(file: File) {
    if (busy) return

    setError('')

    try {
      const dataset = await upload.mutateAsync(file)
      selectDataset(dataset.id)
    } catch (error) {
      setError(getErrorMessage(error))
    }
  }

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

      <input
        ref={inputRef}
        type="file"
        accept=".csv,.tsv,.xlsx,.json,.parquet"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]

          if (file) void uploadFile(file)

          event.target.value = ''
        }}
      />

      <button
        type="button"
        disabled={busy}
        className={`upload-zone ${dragging ? 'dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)

          const file = event.dataTransfer.files[0]

          if (file) void uploadFile(file)
        }}
      >
        {upload.isPending
          ? <LoaderCircle className="spinner" size={30} />
          : <UploadCloud size={30} />}

        <strong>
          {upload.isPending
            ? 'Uploading dataset…'
            : 'Drop a dataset here'}
        </strong>

        <span>or click to browse</span>
        <small>CSV · TSV · XLSX · JSON · Parquet</small>
      </button>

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
