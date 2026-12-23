import { describe, expect, it, vi } from 'vitest'

import {
  render,
  screen,
  fireEvent,
} from '@testing-library/react'

import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'

import { DatasetUploadGuide } from './DatasetUploadGuide'
import { datasetsApi } from '../../api/datasets'

vi.mock('../../api/datasets', () => ({
  datasetsApi: {
    upload: vi.fn(),
  },
}))

function renderUpload() {
  const client = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={client}>
      <DatasetUploadGuide />
    </QueryClientProvider>,
  )
}

describe('Dataset upload validation', () => {
  it('rejects unsupported file formats', () => {
    const { container } = renderUpload()

    const input = container.querySelector(
      'input[type="file"]',
    )!

    const file = new File(
      ['example'],
      'example.exe',
    )

    fireEvent.change(input, {
      target: { files: [file] },
    })

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Unsupported file format')

    expect(datasetsApi.upload).not.toHaveBeenCalled()
  })

  it('rejects empty datasets', () => {
    const { container } = renderUpload()

    const input = container.querySelector(
      'input[type="file"]',
    )!

    fireEvent.change(input, {
      target: {
        files: [new File([], 'empty.csv')],
      },
    })

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('This file is empty')

    expect(datasetsApi.upload).not.toHaveBeenCalled()
  })

  it('provides an example CSV download', () => {
    renderUpload()

    expect(
      screen.getByRole('button', {
        name: /download example csv/i,
      }),
    ).toBeInTheDocument()
  })
})
