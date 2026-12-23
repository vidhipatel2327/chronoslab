import { create } from 'zustand'

interface WorkspaceState {
  datasetId: string | null
  timestampColumn: string
  targetColumn: string
  frequency: string
  historyLimit: number

  selectDataset: (id: string | null) => void
  setTimestampColumn: (column: string) => void
  setTargetColumn: (column: string) => void
  setFrequency: (frequency: string) => void
  setHistoryLimit: (limit: number) => void
}

export const useWorkspace = create<WorkspaceState>(
  (set) => ({
    datasetId: null,
    timestampColumn: '',
    targetColumn: '',
    frequency: '',
    historyLimit: 1440,

    selectDataset: (id) =>
      set({
        datasetId: id,
        timestampColumn: '',
        targetColumn: '',
        frequency: '',
      }),

    setTimestampColumn: (column) =>
      set({ timestampColumn: column }),

    setTargetColumn: (column) =>
      set({ targetColumn: column }),

    setFrequency: (frequency) =>
      set({ frequency }),

    setHistoryLimit: (limit) =>
      set({ historyLimit: limit }),
  }),
)
