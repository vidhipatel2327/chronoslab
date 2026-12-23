import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'

import { datasetsApi } from '../../api/datasets'
import { getErrorMessage } from '../../api/client'
import { useWorkspace } from '../../stores/workspace'
import { downloadExperimentFile } from '../../utils/experiments'

const FORMATS = ['.csv', '.tsv', '.xlsx', '.json', '.parquet']

function downloadTemplate() {
  const rows = ['timestamp,sales,customers']

  for (let index = 0; index < 365; index += 1) {
    const date = new Date(Date.UTC(2025, 0, index + 1))
      .toISOString()
      .slice(0, 10)

    const weekly = Math.sin(index * Math.PI * 2 / 7)

    const sales = Math.round(
      1200 + index * 0.8 + weekly * 180,
    )

    const customers = Math.round(
      80 + index * 0.04 + weekly * 12,
    )

    rows.push(`${date},${sales},${customers}`)
  }

  downloadExperimentFile(
    'chronoslab-example-sales.csv',
    rows.join('\r\n'),
    'text/csv;charset=utf-8',
  )
}

export function DatasetUploadGuide() {
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  const selectDataset = useWorkspace(
    (state) => state.selectDataset,
  )

  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [filename, setFilename] = useState('')

  const upload = useMutation({
    mutationFn: (file: File) => datasetsApi.upload(file),

    onSuccess: async (dataset) => {
      selectDataset(dataset.id)

      await queryClient.invalidateQueries()
    },
  })

  function submit(file: File | undefined) {
    if (!file || upload.isPending) return

    upload.reset()
    setError('')
    setFilename(file.name)

    const extension = file.name
      .slice(file.name.lastIndexOf('.'))
      .toLowerCase()

    if (!FORMATS.includes(extension)) {
      setError(
        'Unsupported file format. Choose CSV, TSV, XLSX, JSON or Parquet.',
      )
      return
    }

    if (file.size === 0) {
      setError('This file is empty. Choose a dataset containing observations.')
      return
    }

    upload.mutate(file)
  }

  return (
    <section className="dataset-upload-guide panel">
      <div className="panel-heading">
        <div>
          <h2>Import your own data</h2>
          <p>Start with historical observations from your computer.</p>
        </div>

        <FileSpreadsheet size={22} />
      </div>

      <div className="upload-guide-grid">
        <div
          className={`guided-dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(event) => {
            event.preventDefault()
            if (!upload.isPending) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)

            if (event.dataTransfer.files.length > 1) {
              setError('Please upload one dataset at a time.')
              return
            }

            submit(event.dataTransfer.files[0])
          }}
        >
          {upload.isPending
            ? <LoaderCircle size={36} className="spinner" />
            : <Upload size={36} />}

          <strong>
            {upload.isPending
              ? 'Uploading and validating dataset...'
              : 'Drag and drop your dataset here'}
          </strong>

          <p>Or browse files from your computer.</p>

          <input
            ref={inputRef}
            type="file"
            accept={FORMATS.join(',')}
            hidden
            onChange={(event) => {
              submit(event.target.files?.[0])
              event.target.value = ''
            }}
          />

          <button
            type="button"
            className="primary-button"
            disabled={upload.isPending}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={16} />
            Browse files
          </button>

          <small>CSV · TSV · XLSX · JSON · Parquet</small>
          <small>Default upload limit: 100 MiB</small>
        </div>

        <div className="upload-requirements">
          <h3>What should my dataset contain?</h3>

          <p>
            Include a timestamp column and at least one
            numerical variable you want to analyze.
          </p>

          <div className="experiment-table-scroll">
            <table className="experiment-table">
              <thead>
                <tr>
                  <th>timestamp</th>
                  <th>sales</th>
                  <th>customers</th>
                </tr>
              </thead>

              <tbody>
                <tr><td>2025-01-01</td><td>1200</td><td>80</td></tr>
                <tr><td>2025-01-02</td><td>1342</td><td>89</td></tr>
                <tr><td>2025-01-03</td><td>1377</td><td>92</td></tr>
              </tbody>
            </table>
          </div>

          <p>
            Use consistent timestamps, meaningful column
            names and enough historical observations for
            your chosen model.
          </p>

          <button
            type="button"
            className="experiment-secondary-button"
            onClick={downloadTemplate}
          >
            <Download size={16} />
            Download example CSV
          </button>

          <small className="upload-template-note">
            Includes 365 synthetic daily sales observations.
          </small>
        </div>
      </div>

      {(error || upload.isError) && (
        <div className="error-banner" role="alert">
          <AlertCircle size={18} />
          {error || getErrorMessage(upload.error)}
        </div>
      )}

      {upload.isSuccess && !error && (
        <div className="registry-integrity-success" role="status">
          <CheckCircle2 size={20} />

          <div>
            <strong>Dataset imported successfully</strong>
            <p>
              {filename} contains
              {' '}{upload.data.rows.toLocaleString()} rows
              and {upload.data.columns} columns.
              Review its statistical profile below before forecasting.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
