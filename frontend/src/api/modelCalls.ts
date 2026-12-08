import { api } from './client'

export type ModelCallSource =
  | 'agent'
  | 'agent_context_compaction'
  | 'agent_runtime_compaction'
  | 'theme_generation'
  | 'template_generation'
  | 'image_generation'
  | 'image_edit'
  | 'connection_test'

export type ModelCallStatus = 'running' | 'completed' | 'failed' | 'cancelled' | 'abandoned'

export type ModelCallSortField =
  | 'started_at'
  | 'model_name'
  | 'duration_ms'
  | 'first_token_ms'
  | 'input_tokens'
  | 'output_tokens'
  | 'output_tps'

export interface ModelCallRecord {
  id: number
  model_id: number
  model_kind: 'chat' | 'image' | string
  provider_id: number | null
  provider_name: string
  provider_type: string
  model_name: string
  model_display_name: string
  user_id: number | null
  username: string
  user_display_name: string
  document_id: number | null
  document_title: string
  source: ModelCallSource
  source_id: string
  reasoning_effort: string
  endpoint: string
  is_stream: boolean
  client_ip: string
  ip_region: string
  status: ModelCallStatus
  http_status: number | null
  usage_reported: boolean
  input_tokens: number | null
  output_tokens: number | null
  cache_read_tokens: number | null
  cache_write_tokens: number | null
  reasoning_tokens: number | null
  first_token_ms: number | null
  duration_ms: number | null
  output_tps: number | null
  attempt: number
  turn: number | null
  request_id: string
  error_message: string
  started_at: string
  finished_at: string | null
}

export interface ModelCallSummary {
  total_calls: number
  completed_calls: number
  failed_calls: number
  running_calls: number
  cancelled_calls: number
  success_rate: number | null
  input_tokens: number
  output_tokens: number
  cache_read_tokens: number
  cache_write_tokens: number
  reasoning_tokens: number
  cache_hit_rate: number | null
  avg_first_token_ms: number | null
  avg_duration_ms: number | null
  avg_output_tps: number | null
}

export interface ModelCallListResult {
  items: ModelCallRecord[]
  total: number
  page: number
  page_size: number
  summary: ModelCallSummary
  pending_region_ip_count: number
}

export interface ModelCallFilterOption {
  value: string
  label: string
  extra: string
}

export interface ModelCallFilterOptions {
  providers: ModelCallFilterOption[]
  models: ModelCallFilterOption[]
  users: ModelCallFilterOption[]
}

export interface ModelCallQuery {
  page?: number
  page_size?: number
  status?: ModelCallStatus
  source?: ModelCallSource
  model_kind?: 'chat' | 'image'
  provider_id?: number
  model_name?: string
  user_id?: number
  is_stream?: boolean
  reasoning_effort?: string
  client_ip?: string
  document_id?: number
  started_at?: string
  ended_at?: string
  keyword?: string
  sort_by?: ModelCallSortField
  sort_order?: 'asc' | 'desc'
}

export interface ResolveRegionsResponse {
  resolved: Record<string, string>
  updated_records: number
  remaining_pending_ips: number
}

export interface CleanupStaleModelCallsResponse {
  recovered_count: number
  completed_count: number
  abandoned_count: number
  remaining_running_count: number
}

function queryString(query: ModelCallQuery): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

export const modelCallsApi = {
  list: (query: ModelCallQuery = {}) => api.get<ModelCallListResult>(`/model-calls${queryString(query)}`),
  get: (id: number) => api.get<ModelCallRecord>(`/model-calls/${id}`),
  filters: () => api.get<ModelCallFilterOptions>('/model-calls/filters'),
  exportCsv: (query: ModelCallQuery = {}) => {
    const { page: _p, page_size: _ps, ...rest } = query
    return api.blob(`/model-calls/export${queryString(rest)}`)
  },
  resolveRegions: (ips?: string[]) =>
    api.post<ResolveRegionsResponse>('/model-calls/resolve-regions', ips && ips.length > 0 ? { ips } : {}),
  cleanupStale: () => api.post<CleanupStaleModelCallsResponse>('/model-calls/cleanup-stale', {}),
}
