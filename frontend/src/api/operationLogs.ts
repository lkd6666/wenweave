import { api } from './client'
import type { OperationLog, OperationLogListResult, OperationLogStatus } from '../types'

export interface OperationLogQuery {
  page?: number
  page_size?: number
  actor_user_id?: number
  action?: string
  resource_type?: string
  document_id?: number
  status?: OperationLogStatus
  client_ip?: string
  started_at?: string
  ended_at?: string
  keyword?: string
}

export interface ClientIpSettings {
  override_enabled: boolean
  client_ip_mode: 'proxy' | 'cdn'
  trusted_proxy_cidrs: string
  trusted_client_ip_headers: string
  trusted_proxy_hops: number
  xff_fallback: 'right_untrusted' | 'leftmost'
  trusted_cdn_proxies: string
  cdn_origin_verify_configured: boolean
  env_client_ip_mode: 'proxy' | 'cdn'
  env_trusted_proxy_cidrs: string
  env_trusted_client_ip_headers: string
  env_trusted_proxy_hops: number
  env_xff_fallback: 'right_untrusted' | 'leftmost'
  env_trusted_cdn_proxies: string
  env_cdn_origin_verify_configured: boolean
  effective_source: 'database' | 'env' | string
  effective_client_ip_mode: 'proxy' | 'cdn'
  effective_trusted_proxy_cidrs: string[]
  effective_trusted_client_ip_headers: string[]
  effective_trusted_proxy_hops: number
  effective_xff_fallback: 'right_untrusted' | 'leftmost'
  effective_trusted_cdn_proxies: string[]
  effective_cdn_origin_verify_configured: boolean
  updated_at?: string | null
}

export interface ClientIpSettingsUpdate {
  override_enabled: boolean
  client_ip_mode: 'proxy' | 'cdn'
  trusted_proxy_cidrs: string
  trusted_client_ip_headers: string
  trusted_proxy_hops: number
  xff_fallback: 'right_untrusted' | 'leftmost'
  trusted_cdn_proxies: string
  cdn_origin_verify_token?: string | null
  clear_cdn_origin_verify_token?: boolean
}

export interface ClientIpDiagnostics {
  peer_ip: string
  peer_trusted: boolean
  resolved_ip: string
  matched_source: string
  effective_source: string
  effective_client_ip_mode: 'proxy' | 'cdn'
  effective_trusted_proxy_cidrs: string[]
  effective_trusted_client_ip_headers: string[]
  effective_trusted_proxy_hops: number
  effective_xff_fallback: 'right_untrusted' | 'leftmost'
  effective_trusted_cdn_proxies: string[]
  effective_cdn_origin_verify_configured: boolean
  cdn_origin_verify_present: boolean
  cdn_origin_verify_matched: boolean
  headers: Record<string, string>
  suggestions: string[]
}

function queryString(query: OperationLogQuery): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

export const operationLogsApi = {
  list: (query: OperationLogQuery = {}) => api.get<OperationLogListResult>(`/operation-logs${queryString(query)}`),
  get: (id: number) => api.get<OperationLog>(`/operation-logs/${id}`),
  getIpSettings: () => api.get<ClientIpSettings>('/operation-logs/ip-settings'),
  updateIpSettings: (payload: ClientIpSettingsUpdate) => api.put<ClientIpSettings>('/operation-logs/ip-settings', payload),
  getIpDiagnostics: () => api.get<ClientIpDiagnostics>('/operation-logs/ip-diagnostics'),
}
