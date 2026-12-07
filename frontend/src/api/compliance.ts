import { api, authenticatedFetch } from './client'
import type { ComplianceReport } from '../types'

export interface ComplianceClientSubmitPayload {
  html_sha256: string
  available: boolean
  detail?: string
  engine_version?: string
  engine_commit?: string
  raw_result?: Record<string, unknown> | null
}

export interface ComplianceClientSubmitResponse {
  accepted: boolean
  reason: string
}

export const complianceApi = {
  /** Server-side static compliance fallback (never launches a server browser). */
  check: (html: string) => api.post<ComplianceReport>('/compliance/check', { html }),

  /** Fetch the exact HTML snapshot requested by an SSE-delegated Agent check. */
  async fetchPendingCheckHtml(
    documentId: number,
    runId: string,
    requestId: string,
    signal?: AbortSignal,
  ): Promise<string | null> {
    const res = await authenticatedFetch(
      `/api/documents/${documentId}/chat-runs/${encodeURIComponent(runId)}/compliance-checks/${encodeURIComponent(requestId)}`,
      { method: 'GET', signal },
    )
    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`拉取待检测 HTML 失败（HTTP ${res.status}）`)
    }
    return await res.text()
  },

  /** Submit browser-evaluated official result (or unavailability signal) for an Agent run. */
  submitPendingCheckResult: (
    documentId: number,
    runId: string,
    requestId: string,
    payload: ComplianceClientSubmitPayload,
  ) =>
    api.post<ComplianceClientSubmitResponse>(
      `/documents/${documentId}/chat-runs/${encodeURIComponent(runId)}/compliance-checks/${encodeURIComponent(requestId)}`,
      payload,
    ),
}
