import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button,
  Card,
  Checkbox,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Grid,
  Input,
  Pagination,
  Popconfirm,
  Popover,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd'
import type { ColumnsType, TableProps } from 'antd/es/table'
import {
  ApiOutlined,
  AppstoreOutlined,
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckCircleOutlined,
  ClearOutlined,
  ClockCircleOutlined,
  DatabaseOutlined,
  DownloadOutlined,
  FileTextOutlined,
  FilterOutlined,
  GlobalOutlined,
  InfoCircleOutlined,
  PictureOutlined,
  ReloadOutlined,
  RobotOutlined,
  SearchOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router'
import {
  modelCallsApi,
  type ModelCallFilterOptions,
  type ModelCallQuery,
  type ModelCallRecord,
  type ModelCallSortField,
  type ModelCallSource,
  type ModelCallStatus,
  type ModelCallSummary,
} from '../../api/modelCalls'
import { FriendlyErrorAlert } from '../../components/FriendlyErrorAlert'
import { showFriendlyErrorToast } from '../../utils/friendlyErrorFeedback'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

const COLUMN_STORAGE_KEY = 'wenweave_admin_model_calls_columns_v1'

type ColumnKey =
  | 'user'
  | 'model'
  | 'reasoning'
  | 'endpoint'
  | 'ip'
  | 'provider'
  | 'stream'
  | 'status'
  | 'tokens'
  | 'latency'
  | 'document'
  | 'started_at'

const ALL_COLUMN_DEFS: Array<{ key: ColumnKey; label: string; defaultVisible: boolean }> = [
  { key: 'user', label: '用户', defaultVisible: true },
  { key: 'model', label: '模型', defaultVisible: true },
  { key: 'reasoning', label: '推理强度', defaultVisible: true },
  { key: 'endpoint', label: '来源 / 端点', defaultVisible: true },
  { key: 'ip', label: 'IP / 地区', defaultVisible: true },
  { key: 'provider', label: '供应商', defaultVisible: true },
  { key: 'stream', label: '类型', defaultVisible: true },
  { key: 'status', label: '状态', defaultVisible: true },
  { key: 'tokens', label: 'TOKEN', defaultVisible: true },
  { key: 'latency', label: '延迟', defaultVisible: true },
  { key: 'document', label: '关联文档', defaultVisible: false },
  { key: 'started_at', label: '时间', defaultVisible: true },
]

const DEFAULT_VISIBLE_COLUMNS: ColumnKey[] = ALL_COLUMN_DEFS.filter((c) => c.defaultVisible).map((c) => c.key)

const SOURCE_OPTIONS: Array<{ value: ModelCallSource; label: string }> = [
  { value: 'agent', label: 'AI 对话' },
  { value: 'agent_context_compaction', label: '上下文压缩' },
  { value: 'agent_runtime_compaction', label: '运行时压缩' },
  { value: 'image_generation', label: 'AI 生图' },
  { value: 'image_edit', label: 'AI 改图' },
  { value: 'theme_generation', label: '主题生成' },
  { value: 'template_generation', label: '组件生成' },
  { value: 'connection_test', label: '连通性测试' },
]

const STATUS_PILLS: Array<{ value: ModelCallStatus | undefined; label: string }> = [
  { value: undefined, label: '全部' },
  { value: 'completed', label: '成功' },
  { value: 'running', label: '运行中' },
  { value: 'failed', label: '失败' },
  { value: 'abandoned', label: '已中断' },
  { value: 'cancelled', label: '已取消' },
]

const REASONING_OPTIONS = [
  { value: 'off', label: 'Off' },
  { value: 'auto', label: 'Auto' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'XHigh' },
  { value: 'max', label: 'Max' },
]

const SOURCE_LABEL_MAP: Record<string, string> = Object.fromEntries(SOURCE_OPTIONS.map((item) => [item.value, item.label]))

const REASONING_LABEL_MAP: Record<string, string> = {
  off: 'Off',
  auto: 'Auto',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'XHigh',
  max: 'Max',
}

const PROVIDER_PILL_TONES = ['indigo', 'violet', 'blue', 'cyan', 'emerald', 'amber'] as const

function providerTone(name: string): (typeof PROVIDER_PILL_TONES)[number] {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return PROVIDER_PILL_TONES[hash % PROVIDER_PILL_TONES.length]
}

function loadSavedColumns(): ColumnKey[] {
  try {
    const raw = window.localStorage.getItem(COLUMN_STORAGE_KEY)
    if (!raw) return DEFAULT_VISIBLE_COLUMNS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return DEFAULT_VISIBLE_COLUMNS
    const validSet = new Set<string>(ALL_COLUMN_DEFS.map((item) => item.key))
    const filtered = parsed.filter((item): item is ColumnKey => typeof item === 'string' && validSet.has(item))
    return filtered.length > 0 ? filtered : DEFAULT_VISIBLE_COLUMNS
  } catch {
    return DEFAULT_VISIBLE_COLUMNS
  }
}

function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return value.toLocaleString()
}

function formatCompactTokens(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(value)
}

function formatDurationMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—'
  if (ms < 1000) return `${ms}ms`
  const sec = ms / 1000
  if (sec < 60) return `${sec.toFixed(2)}s`
  const mins = Math.floor(sec / 60)
  const rem = Math.round(sec % 60)
  return `${mins}m ${rem}s`
}

function latencyToneClass(ms: number | null | undefined, fastMs: number, slowMs: number): string {
  if (ms === null || ms === undefined) return 'is-muted'
  if (ms <= fastMs) return 'is-fast'
  if (ms <= slowMs) return 'is-warn'
  return 'is-slow'
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function isLikelyPublicIp(ip: string): boolean {
  const value = (ip || '').trim()
  if (!value) return false
  if (value === '127.0.0.1' || value === '::1' || value === 'localhost') return false
  if (value.startsWith('10.') || value.startsWith('192.168.') || value.startsWith('169.254.')) return false
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(value)) return false
  if (/^(fc|fd|fe80):/i.test(value)) return false
  return true
}

function formatModelLabel(row: ModelCallRecord): { label: string; isDeleted: boolean } {
  const name = (row.model_name || row.model_display_name || '').trim()
  if (name) return { label: name, isDeleted: false }
  return {
    label: row.model_id ? `已删除模型 #${row.model_id}` : '未知模型',
    isDeleted: true,
  }
}

function renderStatusTag(status: ModelCallStatus, httpStatus: number | null) {
  const codeSuffix = httpStatus ? ` · ${httpStatus}` : ''
  switch (status) {
    case 'completed':
      return <Tag color="success" style={{ marginInlineEnd: 0 }}>成功{codeSuffix}</Tag>
    case 'failed':
      return <Tag color="error" style={{ marginInlineEnd: 0 }}>失败{codeSuffix}</Tag>
    case 'running':
      return (
        <Tag
          color="processing"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginInlineEnd: 0 }}
        >
          <span className="admin-live-dot" />
          运行中
        </Tag>
      )
    case 'cancelled':
      return <Tag color="warning" style={{ marginInlineEnd: 0 }}>已取消</Tag>
    case 'abandoned':
      return <Tag color="volcano" style={{ marginInlineEnd: 0 }}>已中断</Tag>
    default:
      return <Tag style={{ marginInlineEnd: 0 }}>{status}</Tag>
  }
}

function renderReasoningText(effort: string) {
  const key = (effort || '').trim().toLowerCase()
  if (!key) return <Text type="secondary">—</Text>
  const label = REASONING_LABEL_MAP[key] ?? effort
  if (key === 'off') return <span className="model-calls-effort is-off">{label}</span>
  if (key === 'xhigh' || key === 'max') return <span className="model-calls-effort is-xhigh">{label}</span>
  if (key === 'high') return <span className="model-calls-effort is-high">{label}</span>
  return <span className="model-calls-effort">{label}</span>
}

const EMPTY_SUMMARY: ModelCallSummary = {
  total_calls: 0,
  completed_calls: 0,
  failed_calls: 0,
  running_calls: 0,
  cancelled_calls: 0,
  success_rate: null,
  input_tokens: 0,
  output_tokens: 0,
  cache_read_tokens: 0,
  cache_write_tokens: 0,
  reasoning_tokens: 0,
  cache_hit_rate: null,
  avg_first_token_ms: null,
  avg_duration_ms: null,
  avg_output_tps: null,
}

export default function AdminModelCallsPage() {
  const navigate = useNavigate()
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg

  const [items, setItems] = useState<ModelCallRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [summary, setSummary] = useState<ModelCallSummary>(EMPTY_SUMMARY)
  const [pendingRegionCount, setPendingRegionCount] = useState(0)
  const [filterOptions, setFilterOptions] = useState<ModelCallFilterOptions>({
    providers: [],
    models: [],
    users: [],
  })

  const [statusFilter, setStatusFilter] = useState<ModelCallStatus | undefined>(undefined)
  const [sourceFilter, setSourceFilter] = useState<ModelCallSource | undefined>(undefined)
  const [providerFilter, setProviderFilter] = useState<number | undefined>(undefined)
  const [modelFilter, setModelFilter] = useState<string | undefined>(undefined)
  const [userFilter, setUserFilter] = useState<number | undefined>(undefined)
  const [streamFilter, setStreamFilter] = useState<string | undefined>(undefined)
  const [reasoningFilter, setReasoningFilter] = useState<string | undefined>(undefined)
  const [ipFilter, setIpFilter] = useState('')
  const [keyword, setKeyword] = useState('')
  const [timeRange, setTimeRange] = useState<[string, string] | null>(null)
  const [rangePickerKey, setRangePickerKey] = useState(0)
  const [sortBy, setSortBy] = useState<ModelCallSortField>('started_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const [visibleColumns, setVisibleColumns] = useState<ColumnKey[]>(loadSavedColumns)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [cleaningStale, setCleaningStale] = useState(false)
  const [resolvingBatch, setResolvingBatch] = useState(false)
  const [resolvingIp, setResolvingIp] = useState<string | null>(null)
  const [selected, setSelected] = useState<ModelCallRecord | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const buildQuery = useCallback(
    (overrides: Partial<ModelCallQuery> = {}): ModelCallQuery => ({
      page,
      page_size: pageSize,
      status: statusFilter,
      source: sourceFilter,
      provider_id: providerFilter,
      model_name: modelFilter,
      user_id: userFilter,
      is_stream: streamFilter === undefined ? undefined : streamFilter === 'stream',
      reasoning_effort: reasoningFilter,
      client_ip: ipFilter.trim() || undefined,
      keyword: keyword.trim() || undefined,
      started_at: timeRange?.[0],
      ended_at: timeRange?.[1],
      sort_by: sortBy,
      sort_order: sortOrder,
      ...overrides,
    }),
    [
      ipFilter,
      keyword,
      modelFilter,
      page,
      pageSize,
      providerFilter,
      reasoningFilter,
      sortBy,
      sortOrder,
      sourceFilter,
      statusFilter,
      streamFilter,
      timeRange,
      userFilter,
    ],
  )

  const load = useCallback(async (query: ModelCallQuery) => {
    setLoading(true)
    try {
      const result = await modelCallsApi.list(query)
      setItems(result.items)
      setTotal(result.total)
      setPage(result.page)
      setPageSize(result.page_size)
      setSummary(result.summary)
      setPendingRegionCount(result.pending_region_ip_count)
    } catch (err) {
      showFriendlyErrorToast(err, { title: '加载请求日志失败' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void modelCallsApi.filters().then(setFilterOptions).catch(() => undefined)
  }, [])

  useEffect(() => {
    void load(
      buildQuery({
        page: 1,
      }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, sourceFilter, providerFilter, modelFilter, userFilter, streamFilter, reasoningFilter, timeRange, sortBy, sortOrder])

  const handleSearch = () => {
    void load(buildQuery({ page: 1 }))
  }

  const handleReset = () => {
    setStatusFilter(undefined)
    setSourceFilter(undefined)
    setProviderFilter(undefined)
    setModelFilter(undefined)
    setUserFilter(undefined)
    setStreamFilter(undefined)
    setReasoningFilter(undefined)
    setIpFilter('')
    setKeyword('')
    setTimeRange(null)
    setRangePickerKey((value) => value + 1)
    setSortBy('started_at')
    setSortOrder('desc')
    void load({ page: 1, page_size: pageSize, sort_by: 'started_at', sort_order: 'desc' })
  }

  const handleToggleColumn = (key: ColumnKey, checked: boolean) => {
    setVisibleColumns((prev) => {
      const next = checked ? (prev.includes(key) ? prev : [...prev, key]) : prev.filter((item) => item !== key)
      const finalCols = next.length > 0 ? next : prev
      try {
        window.localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(finalCols))
      } catch {
        // Ignore storage quota errors.
      }
      return finalCols
    })
  }

  const handleResetColumns = () => {
    setVisibleColumns(DEFAULT_VISIBLE_COLUMNS)
    try {
      window.localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(DEFAULT_VISIBLE_COLUMNS))
    } catch {
      // Ignore storage quota errors.
    }
  }

  const handleExportCsv = async () => {
    setExporting(true)
    try {
      const blob = await modelCallsApi.exportCsv(buildQuery())
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const now = new Date()
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
      link.download = `model-calls-${stamp}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      message.success('已导出 CSV（最多 10,000 条）')
    } catch (err) {
      showFriendlyErrorToast(err, { title: '导出 CSV 失败' })
    } finally {
      setExporting(false)
    }
  }

  const handleResolveRegions = async (ips?: string[]) => {
    const isSingle = Boolean(ips && ips.length === 1)
    if (isSingle && ips) {
      setResolvingIp(ips[0])
    } else {
      setResolvingBatch(true)
    }
    try {
      const result = await modelCallsApi.resolveRegions(ips)
      const count = Object.keys(result.resolved).length
      if (count > 0) {
        setItems((prev) =>
          prev.map((row) => {
            const hit = row.client_ip ? result.resolved[row.client_ip] : undefined
            return hit ? { ...row, ip_region: hit } : row
          }),
        )
        setSelected((prev) => {
          if (!prev || !prev.client_ip) return prev
          const hit = result.resolved[prev.client_ip]
          return hit ? { ...prev, ip_region: hit } : prev
        })
        setPendingRegionCount(result.remaining_pending_ips)
        message.success(`已解析 ${count} 个 IP，更新 ${result.updated_records} 条记录`)
      } else {
        message.info('未能获取到新的 IP 归属地（可能网络受限或已全部解析）')
      }
    } catch (err) {
      showFriendlyErrorToast(err, { title: '获取 IP 地区失败' })
    } finally {
      setResolvingBatch(false)
      setResolvingIp(null)
    }
  }

  const handleCleanupStale = async () => {
    setCleaningStale(true)
    try {
      const res = await modelCallsApi.cleanupStale()
      if (res.recovered_count > 0) {
        const parts: string[] = []
        if (res.completed_count > 0) parts.push(`补标成功 ${res.completed_count} 条`)
        if (res.abandoned_count > 0) parts.push(`标记已中断 ${res.abandoned_count} 条`)
        message.success(
          `已清理 ${res.recovered_count} 条滞留记录${parts.length > 0 ? `（${parts.join('，')}）` : ''}，当前活跃运行 ${res.remaining_running_count} 条`,
        )
      } else {
        message.info(`未发现可清理的滞留记录，当前活跃运行 ${res.remaining_running_count} 条`)
      }
      await load(buildQuery())
    } catch (err) {
      showFriendlyErrorToast(err, { title: '清理已中断记录失败' })
    } finally {
      setCleaningStale(false)
    }
  }

  const openDetail = async (row: ModelCallRecord) => {
    setSelected(row)
    setDetailLoading(true)
    try {
      setSelected(await modelCallsApi.get(row.id))
    } catch (err) {
      showFriendlyErrorToast(err, { title: '加载请求详情失败' })
    } finally {
      setDetailLoading(false)
    }
  }

  const handleTableChange: TableProps<ModelCallRecord>['onChange'] = (_pagination, _filters, sorter) => {
    const single = Array.isArray(sorter) ? sorter[0] : sorter
    const colKey = single?.columnKey ? String(single.columnKey) : ''
    const fieldMap: Record<string, ModelCallSortField> = {
      model: 'model_name',
      started_at: 'started_at',
      tokens: 'input_tokens',
      latency: 'duration_ms',
    }
    const nextField = fieldMap[colKey]
    if (!nextField || !single?.order) {
      setSortBy('started_at')
      setSortOrder('desc')
      return
    }
    setSortBy(nextField)
    setSortOrder(single.order === 'ascend' ? 'asc' : 'desc')
  }

  const activeAdvancedCount = useMemo(() => {
    let count = 0
    if (sourceFilter) count += 1
    if (providerFilter !== undefined) count += 1
    if (modelFilter) count += 1
    if (userFilter !== undefined) count += 1
    if (streamFilter) count += 1
    if (reasoningFilter) count += 1
    if (ipFilter.trim()) count += 1
    if (timeRange) count += 1
    return count
  }, [ipFilter, modelFilter, providerFilter, reasoningFilter, sourceFilter, streamFilter, timeRange, userFilter])

  const hasAnyFilter = Boolean(statusFilter || keyword.trim() || activeAdvancedCount > 0)

  const visibleSet = useMemo(() => new Set<ColumnKey>(visibleColumns), [visibleColumns])

  const columns: ColumnsType<ModelCallRecord> = useMemo(() => {
    const list: ColumnsType<ModelCallRecord> = []
    if (visibleSet.has('user')) {
      list.push({
        title: '用户',
        key: 'user',
        width: 120,
        render: (_, row) => (
          <div className="model-calls-user-cell">
            <span className="model-calls-user-name">{row.user_display_name || row.username || '系统'}</span>
            {row.username && row.user_display_name && row.user_display_name !== row.username && (
              <span className="model-calls-subtext">{row.username}</span>
            )}
          </div>
        ),
      })
    }
    if (visibleSet.has('model')) {
      list.push({
        title: '模型',
        key: 'model',
        dataIndex: 'model_name',
        width: 196,
        sorter: true,
        sortOrder: sortBy === 'model_name' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
        render: (_, row) => {
          const { label, isDeleted } = formatModelLabel(row)
          const tip = isDeleted
            ? `原模型记录已删除（ID: ${row.model_id ?? '未知'}）`
            : row.model_display_name && row.model_display_name !== row.model_name
              ? `显示名：${row.model_display_name}`
              : row.model_name
          return (
            <Tooltip title={tip}>
              <div className="model-calls-model-cell">
                <span className="model-calls-model-icon">
                  {row.model_kind === 'image' ? <PictureOutlined /> : <RobotOutlined />}
                </span>
                <span className={`model-calls-model-id${isDeleted ? ' is-deleted' : ''}`}>{label}</span>
              </div>
            </Tooltip>
          )
        },
      })
    }
    if (visibleSet.has('reasoning')) {
      list.push({
        title: '推理强度',
        key: 'reasoning',
        width: 88,
        render: (_, row) => renderReasoningText(row.reasoning_effort),
      })
    }
    if (visibleSet.has('endpoint')) {
      list.push({
        title: '来源 / 端点',
        key: 'endpoint',
        width: 224,
        render: (_, row) => (
          <div className="model-calls-endpoint-cell">
            <span className="model-calls-source-label">
              {SOURCE_LABEL_MAP[row.source] ?? row.source}
              {row.attempt > 1 ? ` · 重试 #${row.attempt}` : ''}
            </span>
            {row.endpoint ? (
              <Tooltip title={row.endpoint}>
                <span className="model-calls-endpoint-path">上游: {row.endpoint}</span>
              </Tooltip>
            ) : null}
          </div>
        ),
      })
    }
    if (visibleSet.has('ip')) {
      list.push({
        title: 'IP',
        key: 'ip',
        width: 156,
        render: (_, row) => {
          if (!row.client_ip) return <Text type="secondary">—</Text>
          const canLookup = !row.ip_region && isLikelyPublicIp(row.client_ip)
          return (
            <div className="model-calls-ip-cell">
              <span className="model-calls-mono">{row.client_ip}</span>
              {row.ip_region ? (
                <span className="model-calls-subtext">{row.ip_region}</span>
              ) : canLookup ? (
                <button
                  type="button"
                  className="model-calls-region-btn"
                  disabled={resolvingIp === row.client_ip || resolvingBatch}
                  onClick={() => void handleResolveRegions([row.client_ip])}
                >
                  {resolvingIp === row.client_ip ? '获取中…' : '获取地区'}
                </button>
              ) : null}
            </div>
          )
        },
      })
    }
    if (visibleSet.has('provider')) {
      list.push({
        title: '供应商',
        key: 'provider',
        width: 150,
        render: (_, row) =>
          row.provider_name ? (
            <Tooltip title={row.provider_name}>
              <span className={`model-calls-provider-pill tone-${providerTone(row.provider_name)}`}>
                {row.provider_name}
              </span>
            </Tooltip>
          ) : (
            <Text type="secondary">—</Text>
          ),
      })
    }
    if (visibleSet.has('stream')) {
      list.push({
        title: '类型',
        key: 'stream',
        width: 78,
        render: (_, row) => (
          <Tag color={row.is_stream ? 'blue' : 'default'} style={{ marginInlineEnd: 0 }}>
            {row.is_stream ? '流式' : '非流式'}
          </Tag>
        ),
      })
    }
    if (visibleSet.has('status')) {
      list.push({
        title: '状态',
        key: 'status',
        width: 112,
        render: (_, row) => renderStatusTag(row.status, row.http_status),
      })
    }
    if (visibleSet.has('tokens')) {
      list.push({
        title: 'TOKEN',
        key: 'tokens',
        width: 178,
        sorter: true,
        sortOrder: sortBy === 'input_tokens' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
        render: (_, row) => {
          if (!row.usage_reported && row.input_tokens === null && row.output_tokens === null) {
            return <Text type="secondary" style={{ fontSize: 12 }}>未上报</Text>
          }
          const cacheRead = row.cache_read_tokens ?? 0
          const cacheWrite = row.cache_write_tokens ?? 0
          const reasoningTok = row.reasoning_tokens ?? 0
          const hitRate =
            row.input_tokens && row.input_tokens > 0 && cacheRead > 0
              ? `${((cacheRead * 100) / row.input_tokens).toFixed(1)}%`
              : null
          const tooltipBody = (
            <div style={{ fontSize: 12, lineHeight: 1.7 }}>
              <div>输入 Token：{formatNumber(row.input_tokens)}</div>
              <div>输出 Token：{formatNumber(row.output_tokens)}</div>
              <div>缓存读取：{formatNumber(cacheRead)}{hitRate ? `（命中率 ${hitRate}）` : ''}</div>
              {cacheWrite > 0 && <div>缓存写入：{formatNumber(cacheWrite)}</div>}
              {reasoningTok > 0 && <div>思考 Token：{formatNumber(reasoningTok)}</div>}
            </div>
          )
          return (
            <div className="model-calls-token-cell">
              <div className="model-calls-token-main">
                <span className="model-calls-token-in">
                  <ArrowDownOutlined /> {formatNumber(row.input_tokens)}
                </span>
                <span className="model-calls-token-out">
                  <ArrowUpOutlined /> {formatNumber(row.output_tokens)}
                </span>
                <Tooltip title={tooltipBody}>
                  <InfoCircleOutlined className="model-calls-info-icon" />
                </Tooltip>
              </div>
              {(cacheRead > 0 || cacheWrite > 0) && (
                <div className="model-calls-token-cache">
                  <DatabaseOutlined />
                  <span>{formatCompactTokens(cacheRead > 0 ? cacheRead : cacheWrite)}</span>
                  {hitRate && <span className="model-calls-cache-rate">({hitRate})</span>}
                </div>
              )}
            </div>
          )
        },
      })
    }
    if (visibleSet.has('latency')) {
      list.push({
        title: '延迟',
        key: 'latency',
        width: 158,
        sorter: true,
        sortOrder: sortBy === 'duration_ms' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
        render: (_, row) => {
          const hasFirstToken = row.is_stream && row.first_token_ms !== null && row.first_token_ms !== undefined
          const hasDuration = row.duration_ms !== null && row.duration_ms !== undefined
          const hasTps = row.output_tps !== null && row.output_tps !== undefined
          if (!hasFirstToken && !hasDuration && !hasTps) {
            return <Text type="secondary">—</Text>
          }
          return (
            <div className="model-calls-latency-cell">
              {hasFirstToken && (
                <div className="model-calls-latency-row">
                  <span className="model-calls-latency-label">首字</span>
                  <span className={`model-calls-latency-val ${latencyToneClass(row.first_token_ms, 6000, 15000)}`}>
                    {formatDurationMs(row.first_token_ms)}
                  </span>
                </div>
              )}
              {hasDuration && (
                <div className="model-calls-latency-row">
                  <span className="model-calls-latency-label">总耗时</span>
                  <span className={`model-calls-latency-val ${latencyToneClass(row.duration_ms, 20000, 60000)}`}>
                    {formatDurationMs(row.duration_ms)}
                  </span>
                </div>
              )}
              {hasTps && (
                <div className="model-calls-latency-row">
                  <span className="model-calls-latency-label">TPS</span>
                  <span className="model-calls-latency-val is-tps">
                    {`${row.output_tps!.toFixed(1)} tok/s`}
                  </span>
                </div>
              )}
            </div>
          )
        },
      })
    }
    if (visibleSet.has('document')) {
      list.push({
        title: '关联文档',
        key: 'document',
        width: 170,
        ellipsis: true,
        render: (_, row) =>
          row.document_id ? (
            <Button
              type="link"
              size="small"
              style={{ paddingInline: 0 }}
              onClick={() => navigate(`/editor/${row.document_id}`)}
            >
              {row.document_title || `文档 #${row.document_id}`}
            </Button>
          ) : (
            <Text type="secondary">—</Text>
          ),
      })
    }
    if (visibleSet.has('started_at')) {
      list.push({
        title: '时间',
        key: 'started_at',
        dataIndex: 'started_at',
        width: 164,
        sorter: true,
        sortOrder: sortBy === 'started_at' ? (sortOrder === 'asc' ? 'ascend' : 'descend') : null,
        render: (value: string) => <span className="model-calls-mono model-calls-time">{formatDateTime(value)}</span>,
      })
    }
    list.push({
      title: '操作',
      key: 'action',
      width: 68,
      fixed: 'right',
      render: (_, row) => (
        <Button type="link" size="small" style={{ paddingInline: 0 }} onClick={() => void openDetail(row)}>
          详情
        </Button>
      ),
    })
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleSet, sortBy, sortOrder, resolvingIp, resolvingBatch, navigate])

  const columnSettingsContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 160 }}>
      {ALL_COLUMN_DEFS.map((col) => (
        <Checkbox
          key={col.key}
          checked={visibleSet.has(col.key)}
          onChange={(e) => handleToggleColumn(col.key, e.target.checked)}
        >
          {col.label}
        </Checkbox>
      ))}
      <div style={{ borderTop: '1px solid var(--app-border-subtle)', paddingTop: 6, marginTop: 2 }}>
        <Button type="link" size="small" style={{ padding: 0 }} onClick={handleResetColumns}>
          恢复默认列
        </Button>
      </div>
    </div>
  )

  const detailSpan = isCompact ? 1 : 2

  return (
    <div className="admin-page admin-modern-page model-calls-page">
      <div className="admin-modern-header">
        <div className="admin-modern-header-title">
          <Title level={4} style={{ margin: 0 }}>请求日志</Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            记录每一次模型上游请求（含对话、上下文压缩、生图/改图、主题/组件生成与连通性测试）
          </Text>
        </div>
        <div className="admin-modern-header-actions">
          <Button icon={<GlobalOutlined />} onClick={() => navigate('/admin/operation-logs?openIp=1')}>
            {isCompact ? 'IP 诊断' : '真实 IP 诊断'}
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => void load(buildQuery())} loading={loading}>
            刷新
          </Button>
          {!isCompact && (
            <Popover content={columnSettingsContent} title="显示列设置" trigger="click" placement="bottomRight">
              <Button icon={<AppstoreOutlined />}>列设置</Button>
            </Popover>
          )}
          <Button type="primary" icon={<DownloadOutlined />} onClick={() => void handleExportCsv()} loading={exporting}>
            {isCompact ? '导出' : '导出 CSV'}
          </Button>
        </div>
      </div>

      <div className="model-calls-kpi-grid">
        <div className="model-calls-kpi-card kpi-tone-blue">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">筛选请求数</span>
            <span className="model-calls-kpi-icon"><ApiOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">{formatNumber(summary.total_calls)}</strong>
          <span className="model-calls-kpi-sub">
            成功 {summary.completed_calls} · 失败 {summary.failed_calls}
            {summary.running_calls > 0 ? ` · 运行中 ${summary.running_calls}` : ''}
          </span>
        </div>
        <div className="model-calls-kpi-card kpi-tone-emerald">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">成功率</span>
            <span className="model-calls-kpi-icon"><CheckCircleOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">
            {summary.success_rate !== null ? `${summary.success_rate.toFixed(1)}%` : '—'}
          </strong>
          <span className="model-calls-kpi-sub">已取消 {summary.cancelled_calls}</span>
        </div>
        <div className="model-calls-kpi-card kpi-tone-violet">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">Token（入 / 出）</span>
            <span className="model-calls-kpi-icon"><ThunderboltOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">
            {formatCompactTokens(summary.input_tokens)} / {formatCompactTokens(summary.output_tokens)}
          </strong>
          <span className="model-calls-kpi-sub">
            缓存读取 {formatCompactTokens(summary.cache_read_tokens)}
            {summary.cache_hit_rate !== null ? ` (${summary.cache_hit_rate.toFixed(1)}%)` : ''}
          </span>
        </div>
        <div className="model-calls-kpi-card kpi-tone-amber">
          <div className="model-calls-kpi-head">
            <span className="model-calls-kpi-label">平均延迟（首字 / 总耗时）</span>
            <span className="model-calls-kpi-icon"><ClockCircleOutlined /></span>
          </div>
          <strong className="model-calls-kpi-value">
            {formatDurationMs(summary.avg_first_token_ms)} / {formatDurationMs(summary.avg_duration_ms)}
          </strong>
          <span className="model-calls-kpi-sub">
            平均 TPS：{summary.avg_output_tps !== null ? `${summary.avg_output_tps.toFixed(1)} tok/s` : '—'}
          </span>
        </div>
      </div>

      <Card size="small" className="admin-modern-card model-calls-filter-card">
        <div className="model-calls-filter-top">
          <div className="model-calls-status-pills" role="tablist" aria-label="按请求状态筛选">
            {STATUS_PILLS.map((pill) => {
              const isActive = statusFilter === pill.value
              const isRunningPill = pill.value === 'running'
              return (
                <button
                  key={pill.value ?? 'all'}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`model-calls-status-pill${isActive ? ' is-active' : ''}`}
                  onClick={() => setStatusFilter(pill.value)}
                >
                  {isRunningPill && summary.running_calls > 0 && <span className="admin-live-dot" />}
                  <span>{pill.label}</span>
                  {isRunningPill && summary.running_calls > 0 && (
                    <span className="model-calls-status-pill-count">{summary.running_calls}</span>
                  )}
                </button>
              )
            })}
          </div>
          <div className="model-calls-search-row">
            <Input
              allowClear
              placeholder="搜索模型 / 文档 / 错误 / 请求 ID"
              style={{ flex: '1 1 200px', maxWidth: isCompact ? '100%' : 320 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              suffix={
                <Button
                  type="text"
                  size="small"
                  icon={<SearchOutlined />}
                  onClick={handleSearch}
                  aria-label="搜索"
                />
              }
            />
            <Button
              icon={<FilterOutlined />}
              type={showAdvancedFilters ? 'primary' : 'default'}
              ghost={showAdvancedFilters}
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
            >
              {isCompact ? '筛选' : '高级筛选'}
              {activeAdvancedCount > 0 && (
                <span className="ui-count is-accent" style={{ marginLeft: 4 }}>{activeAdvancedCount}</span>
              )}
            </Button>
            {hasAnyFilter && (
              <Button onClick={handleReset}>重置</Button>
            )}
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="model-calls-filter-grid">
            <Select
              allowClear
              placeholder="全部来源"
              style={{ width: '100%' }}
              value={sourceFilter}
              options={SOURCE_OPTIONS}
              onChange={(value) => setSourceFilter(value)}
            />
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="全部供应商"
              style={{ width: '100%' }}
              value={providerFilter !== undefined ? String(providerFilter) : undefined}
              options={filterOptions.providers.map((item) => ({ value: item.value, label: item.label }))}
              onChange={(value) => setProviderFilter(value ? Number(value) : undefined)}
            />
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="全部模型"
              style={{ width: '100%' }}
              value={modelFilter}
              options={filterOptions.models.map((item) => ({
                value: item.value,
                label: item.extra && item.label !== item.extra ? `${item.extra} (${item.label})` : item.value,
              }))}
              onChange={(value) => setModelFilter(value)}
            />
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="全部用户"
              style={{ width: '100%' }}
              value={userFilter !== undefined ? String(userFilter) : undefined}
              options={filterOptions.users.map((item) => ({ value: item.value, label: item.label }))}
              onChange={(value) => setUserFilter(value ? Number(value) : undefined)}
            />
            <Select
              allowClear
              placeholder="全部类型"
              style={{ width: '100%' }}
              value={streamFilter}
              options={[
                { value: 'stream', label: '流式 (SSE)' },
                { value: 'non_stream', label: '非流式' },
              ]}
              onChange={(value) => setStreamFilter(value)}
            />
            <Select
              allowClear
              placeholder="推理强度"
              style={{ width: '100%' }}
              value={reasoningFilter}
              options={REASONING_OPTIONS}
              onChange={(value) => setReasoningFilter(value)}
            />
            <Input
              allowClear
              placeholder="精确客户端 IP"
              style={{ width: '100%' }}
              value={ipFilter}
              onChange={(e) => setIpFilter(e.target.value)}
              onPressEnter={handleSearch}
            />
            <RangePicker
              key={rangePickerKey}
              style={{ width: '100%' }}
              showTime={{ format: 'HH:mm' }}
              format="MM-DD HH:mm"
              placeholder={['开始时间', '结束时间']}
              onChange={(dates) => {
                if (dates && dates[0] && dates[1]) {
                  setTimeRange([dates[0].toISOString(), dates[1].toISOString()])
                } else {
                  setTimeRange(null)
                }
              }}
            />
          </div>
        )}
      </Card>

      <Card size="small" className="admin-modern-card model-calls-table-card">
        {(summary.running_calls > 0 || statusFilter === 'running') && (
          <div className="admin-stale-banner">
            <div className="admin-stale-banner-left">
              <span className="admin-live-dot" />
              <span>
                {summary.running_calls > 0
                  ? `当前存在 ${summary.running_calls} 条「运行中」记录。服务重启或异常中断遗留的僵尸记录可一键安全回收（不影响仍在执行的任务）。`
                  : '系统启动与后台巡检会自动回收僵尸「运行中」记录；如发现异常滞留也可手动触发核验。'}
              </span>
            </div>
            <Popconfirm
              title="清理已中断的「运行中」记录？"
              description="仅回收关联任务已结束、超时或重启中断的滞留记录；已上报用量的补标为成功，其余标记为已中断，不会影响正在执行的任务。"
              okText="立即清理"
              cancelText="取消"
              onConfirm={() => void handleCleanupStale()}
            >
              <Button size="small" type="primary" ghost icon={<ClearOutlined />} loading={cleaningStale}>
                清理已中断记录
              </Button>
            </Popconfirm>
          </div>
        )}

        <div className="model-calls-table-toolbar">
          <Text type="secondary" style={{ fontSize: 12 }}>
            共 <strong style={{ color: 'var(--app-text)' }}>{total.toLocaleString()}</strong> 条请求记录
          </Text>
          <div className="model-calls-toolbar-right">
            {pendingRegionCount > 0 && (
              <div className="model-calls-region-banner">
                <span>{pendingRegionCount} 个 IP 待获取地区</span>
                <Button
                  type="link"
                  size="small"
                  style={{ paddingInline: 4, height: 'auto' }}
                  loading={resolvingBatch}
                  onClick={() => void handleResolveRegions()}
                >
                  批量获取
                </Button>
              </div>
            )}
          </div>
        </div>

        {isCompact ? (
          <Spin spinning={loading}>
            {items.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无符合条件的请求记录" style={{ paddingBlock: 28 }} />
            ) : (
              <div className="admin-card-list" aria-label="模型请求日志列表">
                {items.map((row) => {
                  const { label: modelLabel, isDeleted } = formatModelLabel(row)
                  const hasTokens = row.usage_reported || row.input_tokens !== null || row.output_tokens !== null
                  const cacheRead = row.cache_read_tokens ?? 0
                  const canLookup = Boolean(row.client_ip && !row.ip_region && isLikelyPublicIp(row.client_ip))
                  return (
                    <article className="admin-record-card" key={row.id}>
                      <div className="admin-record-card-head">
                        <div className="admin-record-card-title">
                          <span className="model-calls-model-icon">
                            {row.model_kind === 'image' ? <PictureOutlined /> : <RobotOutlined />}
                          </span>
                          <span className={`model-calls-model-id${isDeleted ? ' is-deleted' : ''}`}>{modelLabel}</span>
                        </div>
                        {renderStatusTag(row.status, row.http_status)}
                      </div>

                      <div className="admin-record-card-badges">
                        {row.provider_name && (
                          <span className={`model-calls-provider-pill tone-${providerTone(row.provider_name)}`}>
                            {row.provider_name}
                          </span>
                        )}
                        <Tag color={row.is_stream ? 'blue' : 'default'} style={{ marginInlineEnd: 0 }}>
                          {row.is_stream ? '流式' : '非流式'}
                        </Tag>
                        <Tag style={{ marginInlineEnd: 0 }}>
                          {SOURCE_LABEL_MAP[row.source] ?? row.source}
                          {row.attempt > 1 ? ` · #${row.attempt}` : ''}
                        </Tag>
                        {row.reasoning_effort && (
                          <Tag color="purple" style={{ marginInlineEnd: 0 }}>
                            {REASONING_LABEL_MAP[row.reasoning_effort.toLowerCase()] ?? row.reasoning_effort}
                          </Tag>
                        )}
                      </div>

                      <div className="admin-record-metrics">
                        <div className="admin-record-metric">
                          <span className="admin-record-metric-label">Token（入/出）</span>
                          <span className="admin-record-metric-val model-calls-mono">
                            {hasTokens
                              ? `${formatCompactTokens(row.input_tokens)} / ${formatCompactTokens(row.output_tokens)}`
                              : '未上报'}
                          </span>
                        </div>
                        <div className="admin-record-metric">
                          <span className="admin-record-metric-label">总耗时</span>
                          <span className={`admin-record-metric-val model-calls-mono ${latencyToneClass(row.duration_ms, 20000, 60000)}`}>
                            {formatDurationMs(row.duration_ms)}
                          </span>
                        </div>
                        <div className="admin-record-metric">
                          <span className="admin-record-metric-label">
                            {row.output_tps !== null && row.output_tps !== undefined ? '输出速率' : cacheRead > 0 ? '缓存读取' : '首字延迟'}
                          </span>
                          <span className="admin-record-metric-val model-calls-mono">
                            {row.output_tps !== null && row.output_tps !== undefined
                              ? `${row.output_tps.toFixed(1)} t/s`
                              : cacheRead > 0
                                ? formatCompactTokens(cacheRead)
                                : row.is_stream
                                  ? formatDurationMs(row.first_token_ms)
                                  : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="admin-record-card-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <UserOutlined style={{ fontSize: 11, opacity: 0.7 }} />
                          {row.user_display_name || row.username || '系统'}
                        </span>
                        <span className="model-calls-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {row.client_ip || '无 IP'}
                          {row.ip_region ? ` · ${row.ip_region}` : ''}
                          {canLookup && (
                            <button
                              type="button"
                              className="model-calls-region-btn"
                              disabled={resolvingIp === row.client_ip || resolvingBatch}
                              onClick={() => void handleResolveRegions([row.client_ip])}
                            >
                              {resolvingIp === row.client_ip ? '获取中…' : '查地区'}
                            </button>
                          )}
                        </span>
                      </div>

                      <div className="admin-record-card-foot">
                        <span className="model-calls-mono model-calls-time">{formatDateTime(row.started_at)}</span>
                        <Space size={6}>
                          {row.document_id && (
                            <Button
                              size="small"
                              type="text"
                              icon={<FileTextOutlined />}
                              onClick={() => navigate(`/editor/${row.document_id}`)}
                            >
                              文档
                            </Button>
                          )}
                          <Button size="small" type="primary" ghost onClick={() => void openDetail(row)}>
                            详情
                          </Button>
                        </Space>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </Spin>
        ) : (
          <Table
            rowKey="id"
            size="small"
            className="model-calls-table"
            columns={columns}
            dataSource={items}
            loading={loading}
            pagination={false}
            onChange={handleTableChange}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无符合条件的请求记录" /> }}
            scroll={{ x: 'max-content' }}
          />
        )}

        <div className="model-calls-pagination-wrap">
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            simple={isCompact}
            showSizeChanger={!isCompact}
            pageSizeOptions={[20, 50, 100]}
            showTotal={isCompact ? undefined : (count) => `共 ${count.toLocaleString()} 条`}
            onChange={(nextPage, nextPageSize) => {
              const resolvedSize = nextPageSize ?? pageSize
              const targetPage = resolvedSize === pageSize ? nextPage : 1
              setPage(targetPage)
              setPageSize(resolvedSize)
              void load(buildQuery({ page: targetPage, page_size: resolvedSize }))
            }}
          />
        </div>
      </Card>

      <Drawer
        title={selected ? `请求详情 #${selected.id}` : '请求详情'}
        size={isCompact ? '100%' : 620}
        open={!!selected}
        onClose={() => setSelected(null)}
        loading={detailLoading}
      >
        {selected && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {selected.error_message && (
              <FriendlyErrorAlert
                error={selected.error_message}
                context={selected.model_kind === 'image' ? 'image' : 'chat'}
                title="上游请求报错"
              />
            )}
            <Descriptions column={isCompact ? 1 : 2} size="small" bordered>
              <Descriptions.Item label="状态">{renderStatusTag(selected.status, selected.http_status)}</Descriptions.Item>
              <Descriptions.Item label="请求方式">{selected.is_stream ? '流式 (SSE)' : '非流式'}</Descriptions.Item>
              <Descriptions.Item label="用户">
                {selected.user_display_name || selected.username || '系统'}
                {selected.username ? ` (${selected.username})` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="业务来源">{SOURCE_LABEL_MAP[selected.source] ?? selected.source}</Descriptions.Item>
              <Descriptions.Item label="模型 ID" span={detailSpan}>
                <span className={`model-calls-mono${formatModelLabel(selected).isDeleted ? ' model-calls-model-id is-deleted' : ''}`}>
                  {formatModelLabel(selected).label}
                </span>
                {selected.model_display_name && selected.model_display_name !== selected.model_name && (
                  <Text type="secondary" style={{ marginLeft: 8 }}>{selected.model_display_name}</Text>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="供应商">{selected.provider_name || '—'}</Descriptions.Item>
              <Descriptions.Item label="协议类型">{selected.provider_type || '—'}</Descriptions.Item>
              <Descriptions.Item label="推理强度">{renderReasoningText(selected.reasoning_effort)}</Descriptions.Item>
              <Descriptions.Item label="尝试 / 轮次">
                第 {selected.attempt} 次{selected.turn !== null ? ` · 第 ${selected.turn} 轮` : ''}
              </Descriptions.Item>
              <Descriptions.Item label="上游端点" span={detailSpan}>
                <span className="model-calls-mono" style={{ wordBreak: 'break-all' }}>{selected.endpoint || '—'}</span>
              </Descriptions.Item>
              <Descriptions.Item label="客户端 IP">
                <span className="model-calls-mono">{selected.client_ip || '—'}</span>
              </Descriptions.Item>
              <Descriptions.Item label="IP 地区">
                {selected.ip_region || (
                  selected.client_ip && isLikelyPublicIp(selected.client_ip) ? (
                    <Button
                      type="link"
                      size="small"
                      style={{ padding: 0 }}
                      loading={resolvingIp === selected.client_ip}
                      onClick={() => void handleResolveRegions([selected.client_ip])}
                    >
                      获取地区
                    </Button>
                  ) : '—'
                )}
              </Descriptions.Item>
              <Descriptions.Item label="输入 Token">{formatNumber(selected.input_tokens)}</Descriptions.Item>
              <Descriptions.Item label="输出 Token">{formatNumber(selected.output_tokens)}</Descriptions.Item>
              <Descriptions.Item label="缓存读取">{formatNumber(selected.cache_read_tokens)}</Descriptions.Item>
              <Descriptions.Item label="缓存写入">{formatNumber(selected.cache_write_tokens)}</Descriptions.Item>
              <Descriptions.Item label="思考 Token">{formatNumber(selected.reasoning_tokens)}</Descriptions.Item>
              <Descriptions.Item label="用量上报">{selected.usage_reported ? '供应商实报' : '未上报'}</Descriptions.Item>
              <Descriptions.Item label="首字延迟 (TTFT)">
                {selected.is_stream ? formatDurationMs(selected.first_token_ms) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="总耗时">{formatDurationMs(selected.duration_ms)}</Descriptions.Item>
              <Descriptions.Item label="输出速率 (TPS)">
                {selected.output_tps !== null ? `${selected.output_tps.toFixed(1)} tok/s` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="关联文档">
                {selected.document_id ? (
                  <Button
                    type="link"
                    size="small"
                    style={{ padding: 0 }}
                    onClick={() => {
                      setSelected(null)
                      navigate(`/editor/${selected.document_id}`)
                    }}
                  >
                    {selected.document_title || `文档 #${selected.document_id}`}
                  </Button>
                ) : '—'}
              </Descriptions.Item>
              <Descriptions.Item label="开始时间">{formatDateTime(selected.started_at)}</Descriptions.Item>
              <Descriptions.Item label="结束时间">{formatDateTime(selected.finished_at)}</Descriptions.Item>
              <Descriptions.Item label="任务 / Run ID" span={detailSpan}>
                <span className="model-calls-mono" style={{ wordBreak: 'break-all' }}>{selected.source_id || '—'}</span>
              </Descriptions.Item>
              <Descriptions.Item label="请求 ID" span={detailSpan}>
                <span className="model-calls-mono" style={{ wordBreak: 'break-all' }}>{selected.request_id || '—'}</span>
              </Descriptions.Item>
            </Descriptions>
          </Space>
        )}
      </Drawer>
    </div>
  )
}
