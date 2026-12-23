export interface SystemHealth {
  status: string
  application: string
  version: string
}

export interface SystemResources {
  platform: string
  architecture: string
  python: string

  cpu: {
    logical_cores: number | null
    physical_cores: number | null
    usage_percentage: number
  }

  memory: {
    total_bytes: number
    available_bytes: number
    used_bytes: number
    usage_percentage: number
  }

  storage: {
    total_bytes: number
    free_bytes: number
    usage_percentage: number
  }
}

export interface SystemCapabilities {
  hardware: {
    cpu: boolean
    mps: boolean
    cuda: boolean
  }

  forecasting_models: {
    statistical: string[]
    machine_learning: string[]
    deep_learning: string[]
  }

  anomaly_methods: string[]
  supported_formats: string[]
  versions: Record<string, string>
}
