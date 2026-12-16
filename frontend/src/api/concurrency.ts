import { api } from './client'

export type PolicySource = 'user' | 'group' | 'global'

export interface ConcurrencyEnvDefaults {
  global_max_concurrent_runs: number
  default_user_max_concurrent_runs: number
  default_user_starts_per_minute: number
}

export interface ConcurrencyGlobalSettings {
  global_max_concurrent_runs: number
  default_user_max_concurrent_runs: number
  default_user_starts_per_minute: number
  global_max_concurrent_image_generations: number
  default_user_max_concurrent_image_generations: number
  high_priority_reserved_slots: number
  high_priority_threshold: number
  default_user_priority: number
  updated_at?: string | null
  env_defaults: ConcurrencyEnvDefaults
}

export interface ConcurrencyGlobalSettingsUpdate {
  global_max_concurrent_runs: number
  default_user_max_concurrent_runs: number
  default_user_starts_per_minute: number
  global_max_concurrent_image_generations: number
  default_user_max_concurrent_image_generations: number
  high_priority_reserved_slots: number
  high_priority_threshold: number
  default_user_priority: number
}

export interface GroupConcurrencyRule {
  group_id: number
  group_name: string
  member_count: number
  has_rule: boolean
  group_max_concurrent_runs: number | null
  member_max_concurrent_runs: number | null
  member_starts_per_minute: number | null
  group_max_concurrent_image_generations: number | null
  member_max_concurrent_image_generations: number | null
  priority: number | null
  note: string
  updated_at?: string | null
}

export interface GroupConcurrencyRuleUpsert {
  group_max_concurrent_runs: number | null
  member_max_concurrent_runs: number | null
  member_starts_per_minute: number | null
  group_max_concurrent_image_generations: number | null
  member_max_concurrent_image_generations: number | null
  priority: number | null
  note: string
}

export interface UserConcurrencyRule {
  user_id: number
  username: string
  display_name: string
  role: string
  is_active: boolean
  group_ids: number[]
  group_names: string[]
  has_rule: boolean
  max_concurrent_runs: number | null
  starts_per_minute: number | null
  max_concurrent_image_generations: number | null
  priority: number | null
  note: string
  updated_at?: string | null
  effective_max_concurrent_runs: number
  effective_max_concurrent_runs_source: PolicySource
  effective_starts_per_minute: number
  effective_starts_per_minute_source: PolicySource
  effective_max_concurrent_image_generations: number
  effective_max_concurrent_image_generations_source: PolicySource
  effective_priority: number
  effective_priority_source: PolicySource
  is_high_priority: boolean
}

export interface UserConcurrencyRuleUpsert {
  max_concurrent_runs: number | null
  starts_per_minute: number | null
  max_concurrent_image_generations: number | null
  priority: number | null
  note: string
}

export interface ConcurrencyConfig {
  settings: ConcurrencyGlobalSettings
  group_rules: GroupConcurrencyRule[]
  user_rules: UserConcurrencyRule[]
}

export interface RuntimeAgentRunItem {
  run_id: string
  document_id: number
  document_title: string
  session_id: number
  user_id: number
  username: string
  display_name: string
  group_names: string[]
  priority: number
  is_high_priority: boolean
  model_id: number | null
  model_display_name: string
  provider_name: string
  status: string
  last_phase: string
  origin_client_ip: string
  owner_id: string
  created_at?: string | null
  heartbeat_at?: string | null
  last_progress_at?: string | null
  elapsed_seconds: number
}

export interface RuntimeImageGenerationItem {
  id: string
  document_id: number
  document_title: string
  user_id: number
  username: string
  display_name: string
  model_id: number
  model_name: string
  provider_name: string
  operation: string
  purpose: string
  quantity: number
  status: string
  created_at?: string | null
  elapsed_seconds: number
}

export interface RuntimeBackgroundGenerationItem {
  id: string
  kind: 'theme' | 'template'
  title: string
  user_id: number
  username: string
  display_name: string
  model_id: number
  model_name: string
  status: string
  progress_message: string
  created_at?: string | null
  elapsed_seconds: number
}

export interface RuntimeActiveModelCallItem {
  id: number
  source: string
  source_id: string
  model_kind: string
  model_id: number
  model_name: string
  model_display_name: string
  provider_name: string
  endpoint: string
  is_stream: boolean
  user_id: number | null
  username: string
  user_display_name: string
  document_id: number | null
  document_title: string
  client_ip: string
  attempt: number
  turn: number | null
  started_at?: string | null
  elapsed_seconds: number
}

export interface RuntimeUserUsageItem {
  user_id: number
  username: string
  display_name: string
  group_names: string[]
  effective_priority: number
  is_high_priority: boolean
  active_runs: number
  waiting_runs: number
  max_concurrent_runs: number
  starts_last_minute: number
  starts_per_minute: number
  active_image_generations: number
  max_concurrent_image_generations: number
}

export interface RuntimeGroupUsageItem {
  group_id: number
  group_name: string
  member_count: number
  active_runs: number
  group_max_concurrent_runs: number | null
  active_image_generations: number
  group_max_concurrent_image_generations: number | null
  priority: number | null
}

export interface RuntimeSummary {
  executing_runs: number
  waiting_for_input_runs: number
  global_max_concurrent_runs: number
  normal_available_slots: number
  high_priority_reserved_slots: number
  high_priority_threshold: number
  executing_high_priority_runs: number
  executing_normal_runs: number
  active_image_generations: number
  global_max_concurrent_image_generations: number
  active_theme_generations: number
  active_template_generations: number
  active_model_calls: number
  starts_last_minute_total: number
}

export interface RuntimeOverview {
  captured_at: string
  summary: RuntimeSummary
  active_agent_runs: RuntimeAgentRunItem[]
  active_image_generations: RuntimeImageGenerationItem[]
  active_background_generations: RuntimeBackgroundGenerationItem[]
  active_model_calls: RuntimeActiveModelCallItem[]
  user_usages: RuntimeUserUsageItem[]
  group_usages: RuntimeGroupUsageItem[]
}

export const concurrencyApi = {
  getConfig: () => api.get<ConcurrencyConfig>('/concurrency/settings'),
  updateGlobalSettings: (payload: ConcurrencyGlobalSettingsUpdate) =>
    api.put<ConcurrencyGlobalSettings>('/concurrency/settings', payload),
  upsertGroupRule: (groupId: number, payload: GroupConcurrencyRuleUpsert) =>
    api.put<GroupConcurrencyRule>(`/concurrency/groups/${groupId}`, payload),
  deleteGroupRule: (groupId: number) => api.delete<void>(`/concurrency/groups/${groupId}`),
  upsertUserRule: (userId: number, payload: UserConcurrencyRuleUpsert) =>
    api.put<UserConcurrencyRule>(`/concurrency/users/${userId}`, payload),
  deleteUserRule: (userId: number) => api.delete<void>(`/concurrency/users/${userId}`),
  getRuntime: (signal?: AbortSignal) => api.get<RuntimeOverview>('/concurrency/runtime', { signal }),
  cancelAgentRun: (runId: string) =>
    api.post<{ run_id: string; status: string }>(`/concurrency/runtime/agent-runs/${encodeURIComponent(runId)}/cancel`),
  cancelImageGeneration: (generationId: string) =>
    api.post<{ id: string; status: string }>(
      `/concurrency/runtime/image-generations/${encodeURIComponent(generationId)}/cancel`,
    ),
}
