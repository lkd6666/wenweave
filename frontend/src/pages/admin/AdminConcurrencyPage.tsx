import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { formatBeijingTime } from '../../utils/beijingTime'
import {
  Alert,
  Button,
  Card,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Progress,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  ApiOutlined,
  ClearOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  PictureOutlined,
  ReloadOutlined,
  RobotOutlined,
  SaveOutlined,
  SearchOutlined,
  StopOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router'
import {
  concurrencyApi,
  type ConcurrencyConfig,
  type ConcurrencyGlobalSettingsUpdate,
  type GroupConcurrencyRule,
  type GroupConcurrencyRuleUpsert,
  type PolicySource,
  type RuntimeActiveModelCallItem,
  type RuntimeAgentRunItem,
  type RuntimeBackgroundGenerationItem,
  type RuntimeGroupUsageItem,
  type RuntimeImageGenerationItem,
  type RuntimeOverview,
  type RuntimeUserUsageItem,
  type UserConcurrencyRule,
  type UserConcurrencyRuleUpsert,
} from '../../api/concurrency'
import { modelCallsApi } from '../../api/modelCalls'
import { showFriendlyErrorToast } from '../../utils/friendlyErrorFeedback'

const { Title, Text } = Typography

const PRIORITY_PRESETS = [
  { label: '低 (20)', value: 20 },
  { label: '普通 (50)', value: 50 },
  { label: '高 (80)', value: 80 },
  { label: '紧急 (100)', value: 100 },
]

const SOURCE_BADGE: Record<PolicySource, { text: string; color: string }> = {
  user: { text: '个人', color: 'purple' },
  group: { text: '组', color: 'blue' },
  global: { text: '全局', color: 'default' },
}

const RUN_STATUS_TAG: Record<string, { text: string; color: string }> = {
  pending: { text: '准备中', color: 'default' },
  running: { text: '执行中', color: 'processing' },
  waiting_for_input: { text: '等待确认', color: 'gold' },
  cancelling: { text: '停止中', color: 'warning' },
}

const CALL_SOURCE_LABELS: Record<string, string> = {
  agent: 'AI 对话',
  agent_context_compaction: '上下文压缩',
  agent_runtime_compaction: '运行时压缩',
  image_generation: 'AI 生图',
  image_edit: 'AI 改图',
  theme_generation: '主题生成',
  template_generation: '组件生成',
  connection_test: '连通性测试',
}

function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  if (m < 60) return `${m}m ${rem}s`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}m`
}

function renderPriorityTag(priority: number, threshold = 80) {
  if (priority >= 95) return <Tag color="red" style={{ marginInlineEnd: 0 }}>紧急 · {priority}</Tag>
  if (priority >= threshold) return <Tag color="gold" style={{ marginInlineEnd: 0 }}>高优 · {priority}</Tag>
  if (priority <= 30) return <Tag color="default" style={{ marginInlineEnd: 0 }}>低 · {priority}</Tag>
  return <Tag color="blue" style={{ marginInlineEnd: 0 }}>普通 · {priority}</Tag>
}

function renderRunStatusTag(status: string) {
  const meta = RUN_STATUS_TAG[status] ?? { text: status, color: 'default' }
  if (status === 'running') {
    return (
      <Tag
        color={meta.color}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginInlineEnd: 0 }}
      >
        <span className="admin-live-dot" />
        {meta.text}
      </Tag>
    )
  }
  return <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>{meta.text}</Tag>
}

function renderEffectiveCell(value: number, source: PolicySource) {
  const meta = SOURCE_BADGE[source]
  return (
    <Space size={4}>
      <strong className="model-calls-mono">{value}</strong>
      <Tag color={meta.color} style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: '16px', paddingInline: 4 }}>
        {meta.text}
      </Tag>
    </Space>
  )
}

export default function AdminConcurrencyPage() {
  const navigate = useNavigate()
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg
  const [globalForm] = Form.useForm<ConcurrencyGlobalSettingsUpdate>()
  const [groupForm] = Form.useForm<GroupConcurrencyRuleUpsert>()
  const [userForm] = Form.useForm<UserConcurrencyRuleUpsert>()

  const [activeTab, setActiveTab] = useState('runtime')
  const [config, setConfig] = useState<ConcurrencyConfig | null>(null)
  const [runtime, setRuntime] = useState<RuntimeOverview | null>(null)
  const [configLoading, setConfigLoading] = useState(false)
  const runtimeRequest = useRef<AbortController | null>(null)
  const [runtimeLoading, setRuntimeLoading] = useState(false)
  const [savingGlobal, setSavingGlobal] = useState(false)
  const [cleaningStale, setCleaningStale] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const [editingGroup, setEditingGroup] = useState<GroupConcurrencyRule | null>(null)
  const [savingGroup, setSavingGroup] = useState(false)
  const [editingUser, setEditingUser] = useState<UserConcurrencyRule | null>(null)
  const [savingUser, setSavingUser] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [userFilterMode, setUserFilterMode] = useState<'all' | 'custom' | 'high'>('all')
  const [userRulePage, setUserRulePage] = useState(1)
  const [userRulePageSize, setUserRulePageSize] = useState(20)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const loadConfig = useCallback(async () => {
    setConfigLoading(true)
    try {
      const data = await concurrencyApi.getConfig()
      setConfig(data)
      globalForm.setFieldsValue({
        global_max_concurrent_runs: data.settings.global_max_concurrent_runs,
        default_user_max_concurrent_runs: data.settings.default_user_max_concurrent_runs,
        default_user_starts_per_minute: data.settings.default_user_starts_per_minute,
        global_max_concurrent_image_generations: data.settings.global_max_concurrent_image_generations,
        default_user_max_concurrent_image_generations: data.settings.default_user_max_concurrent_image_generations,
        high_priority_reserved_slots: data.settings.high_priority_reserved_slots,
        high_priority_threshold: data.settings.high_priority_threshold,
        default_user_priority: data.settings.default_user_priority,
      })
    } catch (err) {
      showFriendlyErrorToast(err, { title: '加载并发配置失败' })
    } finally {
      setConfigLoading(false)
    }
  }, [globalForm])

  const loadRuntime = useCallback(async (silent = false) => {
    if (runtimeRequest.current) {
      if (silent) return
      runtimeRequest.current.abort()
    }
    const request = new AbortController()
    runtimeRequest.current = request
    if (!silent) setRuntimeLoading(true)
    try {
      const data = await concurrencyApi.getRuntime(request.signal)
      if (!request.signal.aborted) setRuntime(data)
    } catch (err) {
      if (!silent && !request.signal.aborted) showFriendlyErrorToast(err, { title: '加载实时运行状态失败' })
    } finally {
      if (runtimeRequest.current === request) {
        runtimeRequest.current = null
        setRuntimeLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadConfig()
    void loadRuntime()
    return () => runtimeRequest.current?.abort()
  }, [loadConfig, loadRuntime])

  useEffect(() => {
    if (!autoRefresh || activeTab !== 'runtime') return
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadRuntime(true)
      }
    }, 5000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, activeTab, loadRuntime])

  const handleSaveGlobal = async (values: ConcurrencyGlobalSettingsUpdate) => {
    if (values.high_priority_reserved_slots >= values.global_max_concurrent_runs) {
      message.warning('高优先级预留槽位必须小于全局 AI 对话最大并发数')
      return
    }
    setSavingGlobal(true)
    try {
      await concurrencyApi.updateGlobalSettings(values)
      message.success('全局并发设置已保存并立即生效')
      await Promise.all([loadConfig(), loadRuntime(true)])
    } catch (err) {
      showFriendlyErrorToast(err, { title: '保存全局并发设置失败' })
    } finally {
      setSavingGlobal(false)
    }
  }

  const openGroupModal = (rule: GroupConcurrencyRule) => {
    setEditingGroup(rule)
    groupForm.setFieldsValue({
      group_max_concurrent_runs: rule.group_max_concurrent_runs,
      member_max_concurrent_runs: rule.member_max_concurrent_runs,
      member_starts_per_minute: rule.member_starts_per_minute,
      group_max_concurrent_image_generations: rule.group_max_concurrent_image_generations,
      member_max_concurrent_image_generations: rule.member_max_concurrent_image_generations,
      priority: rule.priority,
      note: rule.note,
    })
  }

  const handleSaveGroup = async () => {
    if (!editingGroup) return
    const values = await groupForm.validateFields()
    setSavingGroup(true)
    try {
      await concurrencyApi.upsertGroupRule(editingGroup.group_id, {
        group_max_concurrent_runs: values.group_max_concurrent_runs ?? null,
        member_max_concurrent_runs: values.member_max_concurrent_runs ?? null,
        member_starts_per_minute: values.member_starts_per_minute ?? null,
        group_max_concurrent_image_generations: values.group_max_concurrent_image_generations ?? null,
        member_max_concurrent_image_generations: values.member_max_concurrent_image_generations ?? null,
        priority: values.priority ?? null,
        note: values.note ?? '',
      })
      message.success(`已更新用户组「${editingGroup.group_name}」并发规则`)
      setEditingGroup(null)
      await Promise.all([loadConfig(), loadRuntime(true)])
    } catch (err) {
      showFriendlyErrorToast(err, { title: '保存用户组规则失败' })
    } finally {
      setSavingGroup(false)
    }
  }

  const handleDeleteGroupRule = async (rule: GroupConcurrencyRule) => {
    try {
      await concurrencyApi.deleteGroupRule(rule.group_id)
      message.success(`已清除用户组「${rule.group_name}」的自定义规则`)
      await Promise.all([loadConfig(), loadRuntime(true)])
    } catch (err) {
      showFriendlyErrorToast(err, { title: '清除用户组规则失败' })
    }
  }

  const openUserModal = (rule: UserConcurrencyRule) => {
    setEditingUser(rule)
    userForm.setFieldsValue({
      max_concurrent_runs: rule.max_concurrent_runs,
      starts_per_minute: rule.starts_per_minute,
      max_concurrent_image_generations: rule.max_concurrent_image_generations,
      priority: rule.priority,
      note: rule.note,
    })
  }

  const handleSaveUser = async () => {
    if (!editingUser) return
    const values = await userForm.validateFields()
    setSavingUser(true)
    try {
      await concurrencyApi.upsertUserRule(editingUser.user_id, {
        max_concurrent_runs: values.max_concurrent_runs ?? null,
        starts_per_minute: values.starts_per_minute ?? null,
        max_concurrent_image_generations: values.max_concurrent_image_generations ?? null,
        priority: values.priority ?? null,
        note: values.note ?? '',
      })
      message.success(`已更新用户「${editingUser.display_name || editingUser.username}」并发与优先级`)
      setEditingUser(null)
      await Promise.all([loadConfig(), loadRuntime(true)])
    } catch (err) {
      showFriendlyErrorToast(err, { title: '保存用户规则失败' })
    } finally {
      setSavingUser(false)
    }
  }

  const handleDeleteUserRule = async (rule: UserConcurrencyRule) => {
    try {
      await concurrencyApi.deleteUserRule(rule.user_id)
      message.success(`已清除用户「${rule.display_name || rule.username}」的个人覆盖`)
      await Promise.all([loadConfig(), loadRuntime(true)])
    } catch (err) {
      showFriendlyErrorToast(err, { title: '清除用户规则失败' })
    }
  }

  const handleCancelAgentRun = async (runId: string) => {
    setCancellingId(runId)
    try {
      await concurrencyApi.cancelAgentRun(runId)
      message.success('已发送停止指令')
      await loadRuntime(true)
    } catch (err) {
      showFriendlyErrorToast(err, { title: '停止对话任务失败' })
    } finally {
      setCancellingId(null)
    }
  }

  const handleCancelImageJob = async (id: string) => {
    setCancellingId(id)
    try {
      await concurrencyApi.cancelImageGeneration(id)
      message.success('已发送停止图片任务指令')
      await loadRuntime(true)
    } catch (err) {
      showFriendlyErrorToast(err, { title: '停止图片任务失败' })
    } finally {
      setCancellingId(null)
    }
  }

  const handleCleanupStaleCalls = async () => {
    setCleaningStale(true)
    try {
      const res = await modelCallsApi.cleanupStale()
      if (res.recovered_count > 0) {
        const parts: string[] = []
        if (res.completed_count > 0) parts.push(`补标成功 ${res.completed_count} 条`)
        if (res.abandoned_count > 0) parts.push(`标记已中断 ${res.abandoned_count} 条`)
        message.success(
          `已清理 ${res.recovered_count} 条滞留记录${parts.length > 0 ? `（${parts.join('，')}）` : ''}，当前活跃 ${res.remaining_running_count} 条`,
        )
      } else {
        message.info(`未发现可清理的滞留记录，当前活跃 ${res.remaining_running_count} 条`)
      }
      await loadRuntime(true)
    } catch (err) {
      showFriendlyErrorToast(err, { title: '清理已中断记录失败' })
    } finally {
      setCleaningStale(false)
    }
  }

  const filteredUsers = useMemo(() => {
    const list = config?.user_rules ?? []
    const q = userSearch.trim().toLowerCase()
    return list.filter((item) => {
      if (userFilterMode === 'custom' && !item.has_rule) return false
      if (userFilterMode === 'high' && !item.is_high_priority) return false
      if (!q) return true
      return (
        item.username.toLowerCase().includes(q)
        || item.display_name.toLowerCase().includes(q)
        || item.group_names.some((name) => name.toLowerCase().includes(q))
        || item.note.toLowerCase().includes(q)
      )
    })
  }, [config?.user_rules, userFilterMode, userSearch])

  const paginatedUsers = useMemo(() => {
    const start = (userRulePage - 1) * userRulePageSize
    return filteredUsers.slice(start, start + userRulePageSize)
  }, [filteredUsers, userRulePage, userRulePageSize])

  const highThreshold = config?.settings.high_priority_threshold ?? runtime?.summary.high_priority_threshold ?? 80

  const agentRunColumns: ColumnsType<RuntimeAgentRunItem> = [
    {
      title: '优先级',
      key: 'priority',
      width: 112,
      render: (_, row) => renderPriorityTag(row.priority, highThreshold),
    },
    {
      title: '用户 / 组',
      key: 'user',
      width: 170,
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 500 }}>{row.display_name || row.username}</div>
          <div className="model-calls-subtext">
            {row.username}
            {row.group_names.length > 0 ? ` · ${row.group_names.join(', ')}` : ''}
          </div>
        </div>
      ),
    },
    {
      title: '推文',
      key: 'document',
      width: 210,
      ellipsis: true,
      render: (_, row) => (
        <Button type="link" size="small" style={{ paddingInline: 0 }} onClick={() => navigate(`/editor/${row.document_id}`)}>
          {row.document_title || `文档 #${row.document_id}`}
        </Button>
      ),
    },
    {
      title: '模型 / 供应商',
      key: 'model',
      width: 185,
      render: (_, row) => (
        <div>
          <div className="model-calls-mono" style={{ fontSize: 12 }}>{row.model_display_name || '—'}</div>
          {row.provider_name && <div className="model-calls-subtext">{row.provider_name}</div>}
        </div>
      ),
    },
    {
      title: '状态 / 阶段',
      key: 'status',
      width: 155,
      render: (_, row) => (
        <div>
          {renderRunStatusTag(row.status)}
          {row.last_phase && <div className="model-calls-subtext" style={{ marginTop: 2 }}>{row.last_phase}</div>}
        </div>
      ),
    },
    {
      title: '已耗时',
      dataIndex: 'elapsed_seconds',
      key: 'elapsed',
      width: 88,
      render: (value: number) => <span className="model-calls-mono">{formatElapsed(value)}</span>,
    },
    {
      title: '客户端 IP',
      dataIndex: 'origin_client_ip',
      key: 'ip',
      width: 132,
      render: (value: string) => <span className="model-calls-mono">{value || '—'}</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 96,
      render: (_, row) => (
        <Popconfirm
          title="确定强制停止该 AI 对话任务？"
          description="已完成的工具修改会按 checkpoint 规则尽量保留。"
          okText="停止"
          okButtonProps={{ danger: true }}
          cancelText="取消"
          onConfirm={() => void handleCancelAgentRun(row.run_id)}
        >
          <Button
            danger
            type="link"
            size="small"
            icon={<StopOutlined />}
            loading={cancellingId === row.run_id}
            disabled={row.status === 'cancelling'}
          >
            停止
          </Button>
        </Popconfirm>
      ),
    },
  ]

  const imageRunColumns: ColumnsType<RuntimeImageGenerationItem> = [
    {
      title: '用户',
      key: 'user',
      width: 140,
      render: (_, row) => row.display_name || row.username,
    },
    {
      title: '推文',
      key: 'doc',
      render: (_, row) => (
        <Button type="link" size="small" style={{ paddingInline: 0 }} onClick={() => navigate(`/editor/${row.document_id}`)}>
          {row.document_title}
        </Button>
      ),
    },
    {
      title: '模型',
      key: 'model',
      render: (_, row) => (
        <span>
          <span className="model-calls-mono">{row.model_name}</span>
          {row.provider_name ? ` · ${row.provider_name}` : ''}
        </span>
      ),
    },
    {
      title: '类型',
      key: 'op',
      width: 110,
      render: (_, row) => (
        <Tag>{row.operation === 'edit' ? '改图' : '生图'} ×{row.quantity}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 92,
      render: (value: string) => <Tag color={value === 'running' ? 'processing' : 'default'}>{value === 'running' ? '生成中' : '排队中'}</Tag>,
    },
    {
      title: '已耗时',
      dataIndex: 'elapsed_seconds',
      width: 84,
      render: (value: number) => <span className="model-calls-mono">{formatElapsed(value)}</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 88,
      render: (_, row) => (
        <Popconfirm title="确定停止该图片生成任务？" okText="停止" okButtonProps={{ danger: true }} cancelText="取消" onConfirm={() => void handleCancelImageJob(row.id)}>
          <Button danger type="link" size="small" loading={cancellingId === row.id}>停止</Button>
        </Popconfirm>
      ),
    },
  ]

  const activeCallColumns: ColumnsType<RuntimeActiveModelCallItem> = [
    { title: '用户', key: 'user', width: 120, render: (_, row) => row.user_display_name || row.username || '系统' },
    { title: '来源', dataIndex: 'source', width: 112, render: (v: string) => CALL_SOURCE_LABELS[v] ?? v },
    {
      title: '模型',
      key: 'model',
      width: 185,
      render: (_, row) => {
        const name = (row.model_name || row.model_display_name || '').trim()
        return name ? (
          <Tooltip title={name}>
            <span className="model-calls-model-id">{name}</span>
          </Tooltip>
        ) : (
          <span className="model-calls-model-id is-deleted">已删除模型</span>
        )
      },
    },
    {
      title: '供应商',
      dataIndex: 'provider_name',
      width: 138,
      render: (v: string) =>
        v ? (
          <Tooltip title={v}>
            <span className="model-calls-provider-pill tone-blue">{v}</span>
          </Tooltip>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: '端点',
      dataIndex: 'endpoint',
      ellipsis: true,
      render: (v: string) =>
        v ? (
          <Tooltip title={v}>
            <span className="model-calls-mono" style={{ fontSize: 12 }}>{v}</span>
          </Tooltip>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: '类型',
      dataIndex: 'is_stream',
      width: 76,
      render: (v: boolean) => <Tag color={v ? 'blue' : 'default'}>{v ? '流式' : '非流式'}</Tag>,
    },
    {
      title: '已耗时',
      dataIndex: 'elapsed_seconds',
      width: 84,
      render: (v: number) => <span className="model-calls-mono">{formatElapsed(v)}</span>,
    },
  ]

  const bgColumns: ColumnsType<RuntimeBackgroundGenerationItem> = [
    { title: '类型', dataIndex: 'kind', width: 88, render: (v: string) => <Tag color={v === 'theme' ? 'purple' : 'cyan'}>{v === 'theme' ? '主题' : '组件'}</Tag> },
    { title: '任务', dataIndex: 'title', ellipsis: true },
    { title: '用户', key: 'user', width: 120, render: (_, r) => r.display_name || r.username },
    { title: '模型', dataIndex: 'model_name', width: 160 },
    { title: '进度', dataIndex: 'progress_message', width: 160, render: (v: string) => v || '执行中' },
    { title: '已耗时', dataIndex: 'elapsed_seconds', width: 84, render: (v: number) => <span className="model-calls-mono">{formatElapsed(v)}</span> },
  ]

  const userUsageColumns: ColumnsType<RuntimeUserUsageItem> = [
    {
      title: '用户',
      key: 'user',
      render: (_, r) => (
        <span>
          <strong>{r.display_name}</strong> <Text type="secondary">({r.username})</Text>
        </span>
      ),
    },
    { title: '优先级', key: 'prio', width: 112, render: (_, r) => renderPriorityTag(r.effective_priority, highThreshold) },
    {
      title: '对话并发',
      key: 'runs',
      width: 130,
      render: (_, r) => (
        <span className="model-calls-mono">
          <strong style={{ color: r.active_runs >= r.max_concurrent_runs ? '#ff4d4f' : undefined }}>{r.active_runs}</strong> / {r.max_concurrent_runs}
          {r.waiting_runs > 0 ? ` (+${r.waiting_runs}等)` : ''}
        </span>
      ),
    },
    {
      title: '近1分钟启动',
      key: 'starts',
      width: 120,
      render: (_, r) => (
        <span className="model-calls-mono">
          {r.starts_last_minute} / {r.starts_per_minute}
        </span>
      ),
    },
    {
      title: '生图并发',
      key: 'img',
      width: 110,
      render: (_, r) => (
        <span className="model-calls-mono">
          {r.active_image_generations} / {r.max_concurrent_image_generations}
        </span>
      ),
    },
  ]

  const groupUsageColumns: ColumnsType<RuntimeGroupUsageItem> = [
    { title: '用户组', dataIndex: 'group_name' },
    { title: '成员数', dataIndex: 'member_count', width: 84 },
    {
      title: '组优先级',
      dataIndex: 'priority',
      width: 110,
      render: (v: number | null) => (v !== null ? renderPriorityTag(v, highThreshold) : <Text type="secondary">继承全局</Text>),
    },
    {
      title: '组对话并发',
      key: 'runs',
      width: 130,
      render: (_, r) => (
        <span className="model-calls-mono">
          {r.active_runs} / {r.group_max_concurrent_runs !== null ? r.group_max_concurrent_runs : '不限'}
        </span>
      ),
    },
    {
      title: '组生图并发',
      key: 'img',
      width: 130,
      render: (_, r) => (
        <span className="model-calls-mono">
          {r.active_image_generations} / {r.group_max_concurrent_image_generations !== null ? r.group_max_concurrent_image_generations : '不限'}
        </span>
      ),
    },
  ]

  const groupRuleColumns: ColumnsType<GroupConcurrencyRule> = [
    {
      title: '用户组',
      key: 'name',
      render: (_, row) => (
        <Space size={6}>
          <strong>{row.group_name}</strong>
          <Text type="secondary">({row.member_count} 人)</Text>
          {row.has_rule && <Tag color="blue">已配置</Tag>}
        </Space>
      ),
    },
    {
      title: '组总对话上限',
      dataIndex: 'group_max_concurrent_runs',
      width: 120,
      render: (v: number | null) => (v !== null ? <strong className="model-calls-mono">{v}</strong> : <Text type="secondary">不限</Text>),
    },
    {
      title: '成员单人对话上限',
      dataIndex: 'member_max_concurrent_runs',
      width: 136,
      render: (v: number | null) => (v !== null ? <span className="model-calls-mono">{v}</span> : <Text type="secondary">继承全局</Text>),
    },
    {
      title: '成员每分钟启动',
      dataIndex: 'member_starts_per_minute',
      width: 128,
      render: (v: number | null) => (v !== null ? <span className="model-calls-mono">{v}</span> : <Text type="secondary">继承全局</Text>),
    },
    {
      title: '组总生图上限',
      dataIndex: 'group_max_concurrent_image_generations',
      width: 120,
      render: (v: number | null) => (v !== null ? <span className="model-calls-mono">{v}</span> : <Text type="secondary">不限</Text>),
    },
    {
      title: '成员生图上限',
      dataIndex: 'member_max_concurrent_image_generations',
      width: 118,
      render: (v: number | null) => (v !== null ? <span className="model-calls-mono">{v}</span> : <Text type="secondary">继承全局</Text>),
    },
    {
      title: '组默认优先级',
      dataIndex: 'priority',
      width: 116,
      render: (v: number | null) => (v !== null ? renderPriorityTag(v, highThreshold) : <Text type="secondary">继承全局</Text>),
    },
    { title: '备注', dataIndex: 'note', ellipsis: true, render: (v: string) => v || '—' },
    {
      title: '操作',
      key: 'action',
      width: 132,
      render: (_, row) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openGroupModal(row)}>
            设置
          </Button>
          {row.has_rule && (
            <Popconfirm title={`清除「${row.group_name}」的自定义规则？`} onConfirm={() => void handleDeleteGroupRule(row)}>
              <Button type="link" danger size="small" icon={<DeleteOutlined />}>清除</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  const userRuleColumns: ColumnsType<UserConcurrencyRule> = [
    {
      title: '用户',
      key: 'user',
      width: 190,
      render: (_, row) => (
        <div>
          <Space size={4}>
            <strong>{row.display_name || row.username}</strong>
            {row.role === 'admin' && <Tag color="geekblue" style={{ marginInlineEnd: 0 }}>管理员</Tag>}
            {!row.is_active && <Tag color="default">停用</Tag>}
          </Space>
          <div className="model-calls-subtext">
            {row.username}
            {row.group_names.length > 0 ? ` · ${row.group_names.join(', ')}` : ''}
          </div>
        </div>
      ),
    },
    {
      title: '生效优先级',
      key: 'priority',
      width: 148,
      render: (_, row) => (
        <Space size={4}>
          {renderPriorityTag(row.effective_priority, highThreshold)}
          <Tag color={SOURCE_BADGE[row.effective_priority_source].color} style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: '16px', paddingInline: 4 }}>
            {SOURCE_BADGE[row.effective_priority_source].text}
          </Tag>
        </Space>
      ),
    },
    {
      title: '生效对话并发',
      key: 'runs',
      width: 132,
      render: (_, row) => renderEffectiveCell(row.effective_max_concurrent_runs, row.effective_max_concurrent_runs_source),
    },
    {
      title: '每分钟启动上限',
      key: 'starts',
      width: 136,
      render: (_, row) => renderEffectiveCell(row.effective_starts_per_minute, row.effective_starts_per_minute_source),
    },
    {
      title: '生效生图并发',
      key: 'images',
      width: 132,
      render: (_, row) => renderEffectiveCell(row.effective_max_concurrent_image_generations, row.effective_max_concurrent_image_generations_source),
    },
    { title: '备注', dataIndex: 'note', ellipsis: true, render: (v: string) => v || '—' },
    {
      title: '操作',
      key: 'action',
      width: 132,
      render: (_, row) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openUserModal(row)}>
            设置
          </Button>
          {row.has_rule && (
            <Popconfirm title={`清除「${row.display_name || row.username}」的个人覆盖？`} onConfirm={() => void handleDeleteUserRule(row)}>
              <Button type="link" danger size="small" icon={<DeleteOutlined />}>清除</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  const sum = runtime?.summary
  const runPercent = sum && sum.global_max_concurrent_runs > 0
    ? Math.min(100, Math.round((sum.executing_runs * 100) / sum.global_max_concurrent_runs))
    : 0
  const imgPercent = sum && sum.global_max_concurrent_image_generations > 0
    ? Math.min(100, Math.round((sum.active_image_generations * 100) / sum.global_max_concurrent_image_generations))
    : 0

  const activeAgentRuns = runtime?.active_agent_runs ?? []
  const activeImageJobs = runtime?.active_image_generations ?? []
  const activeBgJobs = runtime?.active_background_generations ?? []
  const activeModelCalls = runtime?.active_model_calls ?? []
  const userUsages = runtime?.user_usages ?? []
  const groupUsages = runtime?.group_usages ?? []
  const groupRules = config?.group_rules ?? []
  const hasSuspectedStaleCalls =
    activeModelCalls.length > 0
    && activeAgentRuns.length === 0
    && activeImageJobs.length === 0
    && activeBgJobs.length === 0

  const configuredGroupCount = groupRules.filter((g) => g.has_rule).length
  const configuredUserCount = config?.user_rules.filter((u) => u.has_rule).length ?? 0
  const totalUserCount = config?.user_rules.length ?? 0

  const cleanupStaleButton = activeModelCalls.length > 0 && (
    <Popconfirm
      title="清理已中断的「运行中」调用记录？"
      description="仅回收关联任务已结束、超时或重启中断的滞留记录，不影响仍在执行的任务。"
      okText="立即清理"
      cancelText="取消"
      onConfirm={() => void handleCleanupStaleCalls()}
    >
      <Button size="small" type="primary" ghost icon={<ClearOutlined />} loading={cleaningStale}>
        {isCompact ? '清理滞留' : '清理已中断记录'}
      </Button>
    </Popconfirm>
  )

  return (
    <div className="admin-page admin-modern-page">
      <div className="admin-modern-header">
        <div className="admin-modern-header-title">
          <Title level={4} style={{ margin: 0 }}>并发与运行监控</Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            在线配置全局、用户组与单用户并发限额及优先级（即时热生效），实时查看并管理当前运行任务
          </Text>
        </div>
        <div className="admin-modern-header-actions">
          {activeTab === 'runtime' && (
            <div className="ui-autorefresh-chip">
              {autoRefresh && <span className="admin-live-dot is-emerald" />}
              <span>5s 自动刷新</span>
              <Switch size="small" checked={autoRefresh} onChange={setAutoRefresh} />
            </div>
          )}
          <Button
            icon={<ReloadOutlined />}
            loading={activeTab === 'runtime' ? runtimeLoading : configLoading}
            onClick={() => {
              if (activeTab === 'runtime') void loadRuntime()
              else void loadConfig()
            }}
          >
            刷新
          </Button>
        </div>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        size={isCompact ? 'small' : 'middle'}
        items={[
          {
            key: 'runtime',
            label: (
              <Space size={6}>
                <span>{isCompact ? '运行监控' : '实时运行监控'}</span>
                {sum && sum.executing_runs > 0 && <span className="ui-count is-accent">{sum.executing_runs}</span>}
              </Space>
            ),
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <div className="model-calls-kpi-grid">
                  <div className="model-calls-kpi-card kpi-tone-blue">
                    <div className="model-calls-kpi-head">
                      <span className="model-calls-kpi-label">AI 对话并发槽位</span>
                      <span className="model-calls-kpi-icon"><RobotOutlined /></span>
                    </div>
                    <strong className="model-calls-kpi-value">
                      {sum ? `${sum.executing_runs} / ${sum.global_max_concurrent_runs}` : '—'}
                    </strong>
                    <Progress
                      percent={runPercent}
                      size={['100%', 4]}
                      showInfo={false}
                      status={runPercent >= 90 ? 'exception' : 'normal'}
                      style={{ marginBlock: '2px' }}
                    />
                    <span className="model-calls-kpi-sub">
                      高优 {sum?.executing_high_priority_runs ?? 0} · 普通 {sum?.executing_normal_runs ?? 0}
                      {sum && sum.high_priority_reserved_slots > 0
                        ? ` · 预留 ${sum.high_priority_reserved_slots}（普通余 ${sum.normal_available_slots}）`
                        : ''}
                    </span>
                  </div>
                  <div className="model-calls-kpi-card kpi-tone-amber">
                    <div className="model-calls-kpi-head">
                      <span className="model-calls-kpi-label">等待用户确认</span>
                      <span className="model-calls-kpi-icon"><ClockCircleOutlined /></span>
                    </div>
                    <strong className="model-calls-kpi-value">{sum?.waiting_for_input_runs ?? 0}</strong>
                    <span className="model-calls-kpi-sub">
                      不占并发槽 · 近 1 分启动 {sum?.starts_last_minute_total ?? 0} 次
                    </span>
                  </div>
                  <div className="model-calls-kpi-card kpi-tone-violet">
                    <div className="model-calls-kpi-head">
                      <span className="model-calls-kpi-label">图片生成并发</span>
                      <span className="model-calls-kpi-icon"><PictureOutlined /></span>
                    </div>
                    <strong className="model-calls-kpi-value">
                      {sum ? `${sum.active_image_generations} / ${sum.global_max_concurrent_image_generations}` : '—'}
                    </strong>
                    <Progress
                      percent={imgPercent}
                      size={['100%', 4]}
                      showInfo={false}
                      style={{ marginBlock: '2px' }}
                    />
                    <span className="model-calls-kpi-sub">
                      主题 {sum?.active_theme_generations ?? 0} · 组件 {sum?.active_template_generations ?? 0}
                    </span>
                  </div>
                  <div className="model-calls-kpi-card kpi-tone-cyan">
                    <div className="model-calls-kpi-head">
                      <span className="model-calls-kpi-label">活跃上游请求</span>
                      <span className="model-calls-kpi-icon"><ApiOutlined /></span>
                    </div>
                    <strong className="model-calls-kpi-value">{sum?.active_model_calls ?? 0}</strong>
                    <span className="model-calls-kpi-sub">
                      采集：{formatBeijingTime(runtime?.captured_at, 'HH:mm:ss')}
                    </span>
                  </div>
                </div>

                <Card
                  size="small"
                  className="admin-modern-card"
                  title={
                    <Space size={8}>
                      <span>活跃 AI 对话任务</span>
                      <span className={`ui-count${activeAgentRuns.length > 0 ? ' is-accent' : ''}`}>{activeAgentRuns.length}</span>
                    </Space>
                  }
                  extra={!isCompact && <Text type="secondary" style={{ fontSize: 12 }}>按优先级降序排列</Text>}
                >
                  {isCompact ? (
                    <Spin spinning={runtimeLoading}>
                      {activeAgentRuns.length === 0 ? (
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前没有运行中或等待确认的 AI 对话任务" />
                      ) : (
                        <div className="admin-card-list" aria-label="活跃 AI 对话任务">
                          {activeAgentRuns.map((row) => (
                            <article className="admin-record-card" key={row.run_id}>
                              <div className="admin-record-card-head">
                                <div className="admin-record-card-title">
                                  <UserOutlined style={{ fontSize: 12, opacity: 0.7 }} />
                                  <span>{row.display_name || row.username}</span>
                                </div>
                                {renderRunStatusTag(row.status)}
                              </div>
                              <div className="admin-record-card-badges">
                                {renderPriorityTag(row.priority, highThreshold)}
                                {row.group_names.map((g) => (
                                  <Tag key={g} style={{ marginInlineEnd: 0 }}>{g}</Tag>
                                ))}
                              </div>
                              <div className="admin-record-metrics">
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">模型</span>
                                  <span className="admin-record-metric-val model-calls-mono">
                                    {row.model_display_name || '—'}
                                  </span>
                                </div>
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">阶段</span>
                                  <span className="admin-record-metric-val">{row.last_phase || '执行中'}</span>
                                </div>
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">已耗时</span>
                                  <span className="admin-record-metric-val model-calls-mono">
                                    {formatElapsed(row.elapsed_seconds)}
                                  </span>
                                </div>
                              </div>
                              <div className="admin-record-card-meta">
                                <span>{row.provider_name || '默认供应商'}</span>
                                <span className="model-calls-mono">{row.origin_client_ip || '无 IP'}</span>
                              </div>
                              <div className="admin-record-card-foot">
                                <Button
                                  size="small"
                                  type="text"
                                  icon={<FileTextOutlined />}
                                  style={{ paddingInline: 4, maxWidth: '65%', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                  onClick={() => navigate(`/editor/${row.document_id}`)}
                                >
                                  {row.document_title || `文档 #${row.document_id}`}
                                </Button>
                                <Popconfirm
                                  title="确定强制停止该 AI 对话任务？"
                                  description="已完成的工具修改会按 checkpoint 规则尽量保留。"
                                  okText="停止"
                                  okButtonProps={{ danger: true }}
                                  cancelText="取消"
                                  onConfirm={() => void handleCancelAgentRun(row.run_id)}
                                >
                                  <Button
                                    danger
                                    size="small"
                                    icon={<StopOutlined />}
                                    loading={cancellingId === row.run_id}
                                    disabled={row.status === 'cancelling'}
                                  >
                                    停止
                                  </Button>
                                </Popconfirm>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </Spin>
                  ) : (
                    <Table
                      rowKey="run_id"
                      size="small"
                      className="model-calls-table"
                      columns={agentRunColumns}
                      dataSource={activeAgentRuns}
                      loading={runtimeLoading}
                      pagination={false}
                      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前没有运行中或等待确认的 AI 对话任务" /> }}
                      scroll={{ x: 1020 }}
                    />
                  )}
                </Card>

                {activeImageJobs.length > 0 && (
                  <Card
                    size="small"
                    className="admin-modern-card"
                    title={
                      <Space size={8}>
                        <span>活跃图片生成任务</span>
                        <span className="ui-count is-accent">{activeImageJobs.length}</span>
                      </Space>
                    }
                  >
                    {isCompact ? (
                      <div className="admin-card-list" aria-label="活跃图片生成任务">
                        {activeImageJobs.map((row) => (
                          <article className="admin-record-card" key={row.id}>
                            <div className="admin-record-card-head">
                              <div className="admin-record-card-title">
                                <PictureOutlined style={{ fontSize: 12, opacity: 0.7 }} />
                                <span className="model-calls-mono">{row.model_name}</span>
                              </div>
                              <Tag color={row.status === 'running' ? 'processing' : 'default'} style={{ marginInlineEnd: 0 }}>
                                {row.status === 'running' ? '生成中' : '排队中'}
                              </Tag>
                            </div>
                            <div className="admin-record-card-badges">
                              <Tag style={{ marginInlineEnd: 0 }}>{row.operation === 'edit' ? '改图' : '生图'} ×{row.quantity}</Tag>
                              {row.provider_name && <span className="model-calls-provider-pill tone-violet">{row.provider_name}</span>}
                            </div>
                            <div className="admin-record-card-meta">
                              <span>{row.display_name || row.username}</span>
                              <span className="model-calls-mono">已耗时 {formatElapsed(row.elapsed_seconds)}</span>
                            </div>
                            <div className="admin-record-card-foot">
                              <Button size="small" type="text" icon={<FileTextOutlined />} onClick={() => navigate(`/editor/${row.document_id}`)}>
                                {row.document_title}
                              </Button>
                              <Popconfirm
                                title="确定停止该图片生成任务？"
                                okText="停止"
                                okButtonProps={{ danger: true }}
                                cancelText="取消"
                                onConfirm={() => void handleCancelImageJob(row.id)}
                              >
                                <Button danger size="small" icon={<StopOutlined />} loading={cancellingId === row.id}>停止</Button>
                              </Popconfirm>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <Table
                        rowKey="id"
                        size="small"
                        className="model-calls-table"
                        columns={imageRunColumns}
                        dataSource={activeImageJobs}
                        pagination={false}
                        scroll={{ x: 760 }}
                      />
                    )}
                  </Card>
                )}

                {activeBgJobs.length > 0 && (
                  <Card
                    size="small"
                    className="admin-modern-card"
                    title={
                      <Space size={8}>
                        <span>主题 / 组件后台任务</span>
                        <span className="ui-count is-accent">{activeBgJobs.length}</span>
                      </Space>
                    }
                  >
                    {isCompact ? (
                      <div className="admin-card-list" aria-label="主题与组件后台任务">
                        {activeBgJobs.map((row) => (
                          <article className="admin-record-card" key={row.id}>
                            <div className="admin-record-card-head">
                              <div className="admin-record-card-title">
                                <span>{row.title}</span>
                              </div>
                              <Tag color={row.kind === 'theme' ? 'purple' : 'cyan'} style={{ marginInlineEnd: 0 }}>
                                {row.kind === 'theme' ? '主题' : '组件'}
                              </Tag>
                            </div>
                            <div className="admin-record-card-meta">
                              <span>{row.display_name || row.username}</span>
                              <span className="model-calls-mono">{row.model_name || '—'}</span>
                            </div>
                            <div className="admin-record-card-foot">
                              <Text type="secondary" style={{ fontSize: 12 }}>{row.progress_message || '执行中'}</Text>
                              <span className="model-calls-mono" style={{ fontSize: 12 }}>{formatElapsed(row.elapsed_seconds)}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <Table
                        rowKey="id"
                        size="small"
                        className="model-calls-table"
                        columns={bgColumns}
                        dataSource={activeBgJobs}
                        pagination={false}
                        scroll={{ x: 720 }}
                      />
                    )}
                  </Card>
                )}

                <Card
                  size="small"
                  className="admin-modern-card"
                  title={
                    <Space size={8}>
                      <span>{isCompact ? '活跃上游调用' : '正在请求上游的模型调用'}</span>
                      <span className={`ui-count${activeModelCalls.length > 0 ? ' is-accent' : ''}`}>{activeModelCalls.length}</span>
                    </Space>
                  }
                  extra={
                    <Space size={6} wrap>
                      {cleanupStaleButton}
                      <Button type="link" size="small" style={{ paddingInline: 4 }} onClick={() => navigate('/admin/model-calls')}>
                        {isCompact ? '全部日志' : '查看全部请求日志'}
                      </Button>
                    </Space>
                  }
                >
                  {hasSuspectedStaleCalls && (
                    <div className="admin-stale-banner">
                      <div className="admin-stale-banner-left">
                        <span className="admin-live-dot" />
                        <span>
                          当前无活跃业务任务，但仍有 {activeModelCalls.length} 条上游调用处于「运行中」，可能是服务重启或异常中断遗留记录，可点击右上角安全清理。
                        </span>
                      </div>
                    </div>
                  )}
                  {isCompact ? (
                    activeModelCalls.length === 0 ? (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前没有正在传输的上游模型请求" />
                    ) : (
                      <div className="admin-card-list" aria-label="活跃上游模型调用">
                        {activeModelCalls.map((row) => {
                          const name = (row.model_name || row.model_display_name || '').trim()
                          return (
                            <article className="admin-record-card" key={row.id}>
                              <div className="admin-record-card-head">
                                <div className="admin-record-card-title">
                                  <span className={`model-calls-model-id${name ? '' : ' is-deleted'}`}>
                                    {name || '已删除模型'}
                                  </span>
                                </div>
                                <Tag color="processing" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginInlineEnd: 0 }}>
                                  <span className="admin-live-dot" />
                                  {formatElapsed(row.elapsed_seconds)}
                                </Tag>
                              </div>
                              <div className="admin-record-card-badges">
                                <Tag style={{ marginInlineEnd: 0 }}>{CALL_SOURCE_LABELS[row.source] ?? row.source}</Tag>
                                <Tag color={row.is_stream ? 'blue' : 'default'} style={{ marginInlineEnd: 0 }}>
                                  {row.is_stream ? '流式' : '非流式'}
                                </Tag>
                                {row.provider_name && <span className="model-calls-provider-pill tone-blue">{row.provider_name}</span>}
                              </div>
                              <div className="admin-record-card-meta">
                                <span>{row.user_display_name || row.username || '系统'}</span>
                                <span className="model-calls-mono" style={{ maxWidth: '65%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {row.endpoint || '未记录端点'}
                                </span>
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    )
                  ) : (
                    <Table
                      rowKey="id"
                      size="small"
                      className="model-calls-table"
                      columns={activeCallColumns}
                      dataSource={activeModelCalls}
                      pagination={false}
                      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前没有正在传输的上游模型请求" /> }}
                      scroll={{ x: 780 }}
                    />
                  )}
                </Card>

                <div className="concurrency-usage-split">
                  <Card size="small" className="admin-modern-card" title="用户实时占用与限额">
                    {isCompact ? (
                      userUsages.length === 0 ? (
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无活跃或配置过个人规则的用户" />
                      ) : (
                        <div className="admin-card-list" aria-label="用户实时占用">
                          {userUsages.map((r) => (
                            <article className="admin-record-card" key={r.user_id}>
                              <div className="admin-record-card-head">
                                <div className="admin-record-card-title">
                                  <span>{r.display_name}</span>
                                  <Text type="secondary" style={{ fontSize: 11.5, fontWeight: 400 }}>({r.username})</Text>
                                </div>
                                {renderPriorityTag(r.effective_priority, highThreshold)}
                              </div>
                              <div className="admin-record-metrics">
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">对话并发</span>
                                  <span className="admin-record-metric-val model-calls-mono" style={{ color: r.active_runs >= r.max_concurrent_runs ? '#ef4444' : undefined }}>
                                    {r.active_runs} / {r.max_concurrent_runs}
                                    {r.waiting_runs > 0 ? ` (+${r.waiting_runs})` : ''}
                                  </span>
                                </div>
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">近 1 分启动</span>
                                  <span className="admin-record-metric-val model-calls-mono">
                                    {r.starts_last_minute} / {r.starts_per_minute}
                                  </span>
                                </div>
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">生图并发</span>
                                  <span className="admin-record-metric-val model-calls-mono">
                                    {r.active_image_generations} / {r.max_concurrent_image_generations}
                                  </span>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      )
                    ) : (
                      <Table
                        rowKey="user_id"
                        size="small"
                        className="model-calls-table"
                        columns={userUsageColumns}
                        dataSource={userUsages}
                        pagination={{ pageSize: 10, hideOnSinglePage: true }}
                        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无活跃或配置过个人规则的用户" /> }}
                        scroll={{ x: 520 }}
                      />
                    )}
                  </Card>
                  <Card size="small" className="admin-modern-card" title="用户组实时占用">
                    {isCompact ? (
                      groupUsages.length === 0 ? (
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无用户组" />
                      ) : (
                        <div className="admin-card-list" aria-label="用户组实时占用">
                          {groupUsages.map((r) => (
                            <article className="admin-record-card" key={r.group_id}>
                              <div className="admin-record-card-head">
                                <div className="admin-record-card-title">
                                  <TeamOutlined style={{ fontSize: 12, opacity: 0.7 }} />
                                  <span>{r.group_name}</span>
                                  <Text type="secondary" style={{ fontSize: 11.5, fontWeight: 400 }}>{r.member_count} 人</Text>
                                </div>
                                {r.priority !== null ? renderPriorityTag(r.priority, highThreshold) : <Tag style={{ marginInlineEnd: 0 }}>继承全局</Tag>}
                              </div>
                              <div className="admin-record-metrics cols-2">
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">组对话并发</span>
                                  <span className="admin-record-metric-val model-calls-mono">
                                    {r.active_runs} / {r.group_max_concurrent_runs !== null ? r.group_max_concurrent_runs : '不限'}
                                  </span>
                                </div>
                                <div className="admin-record-metric">
                                  <span className="admin-record-metric-label">组生图并发</span>
                                  <span className="admin-record-metric-val model-calls-mono">
                                    {r.active_image_generations} / {r.group_max_concurrent_image_generations !== null ? r.group_max_concurrent_image_generations : '不限'}
                                  </span>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      )
                    ) : (
                      <Table
                        rowKey="group_id"
                        size="small"
                        className="model-calls-table"
                        columns={groupUsageColumns}
                        dataSource={groupUsages}
                        pagination={{ pageSize: 10, hideOnSinglePage: true }}
                        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无用户组" /> }}
                        scroll={{ x: 460 }}
                      />
                    )}
                  </Card>
                </div>
              </Space>
            ),
          },
          {
            key: 'global',
            label: isCompact ? '全局设置' : '全局并发设置',
            children: (
              <Card className="admin-modern-card" loading={configLoading}>
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 20 }}
                  message="生效规则说明"
                  description="限额优先级：用户个人规则 > 所属用户组规则（同属多个组时取最高值）> 全局默认。同时若用户所属任一用户组设置了「组总并发上限」，该组全部成员同时运行总数不得超过该上限。高优先级用户（生效优先级 ≥ 高优先级阈值）可使用全局预留槽位。"
                />
                <Form
                  form={globalForm}
                  layout="vertical"
                  onFinish={(values) => void handleSaveGlobal(values)}
                  style={{ maxWidth: 860 }}
                >
                  <div className="concurrency-form-grid">
                    <Form.Item
                      name="global_max_concurrent_runs"
                      label="全局 AI 对话最大并发"
                      extra={
                        config
                          ? `.env 默认值：${config.settings.env_defaults.global_max_concurrent_runs}`
                          : undefined
                      }
                      rules={[{ required: true, message: '请输入全局对话最大并发' }]}
                    >
                      <InputNumber min={1} max={500} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="default_user_max_concurrent_runs"
                      label="默认单用户对话最大并发"
                      extra={
                        config
                          ? `.env 默认值：${config.settings.env_defaults.default_user_max_concurrent_runs}`
                          : undefined
                      }
                      rules={[{ required: true, message: '请输入单用户对话并发' }]}
                    >
                      <InputNumber min={1} max={100} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="default_user_starts_per_minute"
                      label="默认单用户每分钟启动上限"
                      extra={
                        config
                          ? `.env 默认值：${config.settings.env_defaults.default_user_starts_per_minute}`
                          : undefined
                      }
                      rules={[{ required: true, message: '请输入每分钟启动上限' }]}
                    >
                      <InputNumber min={1} max={600} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="global_max_concurrent_image_generations"
                      label="全局图片生成最大并发"
                      rules={[{ required: true, message: '请输入全局生图并发' }]}
                    >
                      <InputNumber min={1} max={500} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="default_user_max_concurrent_image_generations"
                      label="默认单用户图片生成并发"
                      rules={[{ required: true, message: '请输入单用户生图并发' }]}
                    >
                      <InputNumber min={1} max={100} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="high_priority_reserved_slots"
                      label={
                        <Space size={4}>
                          <ThunderboltOutlined style={{ color: '#faad14' }} />
                          <span>高优先级预留对话槽位</span>
                        </Space>
                      }
                      extra="设为 0 表示不预留；须小于全局 AI 对话最大并发。普通用户仅可使用（全局上限 - 预留槽位）。"
                      rules={[{ required: true, message: '请输入预留槽位数' }]}
                    >
                      <InputNumber min={0} max={499} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="high_priority_threshold"
                      label="高优先级阈值（1~100）"
                      extra="生效优先级 ≥ 该值的用户可使用预留槽位，默认 80。"
                      rules={[{ required: true, message: '请输入高优先级阈值' }]}
                    >
                      <InputNumber min={1} max={100} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="default_user_priority"
                      label="默认用户优先级（1~100）"
                      extra="未单独设置个人或用户组优先级时使用，默认 50。"
                      rules={[{ required: true, message: '请输入默认用户优先级' }]}
                    >
                      <InputNumber min={1} max={100} style={{ width: '100%' }} />
                    </Form.Item>
                  </div>
                  <Space wrap>
                    <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={savingGlobal}>
                      保存并立即生效
                    </Button>
                    {config?.settings.updated_at && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        上次修改：{formatBeijingTime(config.settings.updated_at)}
                      </Text>
                    )}
                  </Space>
                </Form>
              </Card>
            ),
          },
          {
            key: 'groups',
            label: isCompact
              ? `用户组 (${configuredGroupCount}/${groupRules.length})`
              : `用户组规则（${configuredGroupCount}/${groupRules.length}）`,
            children: (
              <Card className="admin-modern-card">
                {isCompact ? (
                  <Spin spinning={configLoading}>
                    {groupRules.length === 0 ? (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无用户组，请先在「用户组」页面创建" />
                    ) : (
                      <div className="admin-card-list" aria-label="用户组并发规则">
                        {groupRules.map((row) => (
                          <article className="admin-record-card" key={row.group_id}>
                            <div className="admin-record-card-head">
                              <div className="admin-record-card-title">
                                <TeamOutlined style={{ fontSize: 12, opacity: 0.7 }} />
                                <span>{row.group_name}</span>
                                <Text type="secondary" style={{ fontSize: 11.5, fontWeight: 400 }}>{row.member_count} 人</Text>
                              </div>
                              {row.has_rule ? <Tag color="blue" style={{ marginInlineEnd: 0 }}>已配置</Tag> : <Tag style={{ marginInlineEnd: 0 }}>默认</Tag>}
                            </div>
                            <div className="admin-record-metrics">
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">组对话上限</span>
                                <span className="admin-record-metric-val model-calls-mono">
                                  {row.group_max_concurrent_runs !== null ? row.group_max_concurrent_runs : '不限'}
                                </span>
                              </div>
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">成员对话</span>
                                <span className="admin-record-metric-val model-calls-mono">
                                  {row.member_max_concurrent_runs !== null ? row.member_max_concurrent_runs : '继承'}
                                </span>
                              </div>
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">每分启动</span>
                                <span className="admin-record-metric-val model-calls-mono">
                                  {row.member_starts_per_minute !== null ? row.member_starts_per_minute : '继承'}
                                </span>
                              </div>
                            </div>
                            <div className="admin-record-metrics cols-2">
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">组生图 / 成员生图</span>
                                <span className="admin-record-metric-val model-calls-mono">
                                  {row.group_max_concurrent_image_generations !== null ? row.group_max_concurrent_image_generations : '不限'}
                                  {' / '}
                                  {row.member_max_concurrent_image_generations !== null ? row.member_max_concurrent_image_generations : '继承'}
                                </span>
                              </div>
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">组默认优先级</span>
                                <span className="admin-record-metric-val">
                                  {row.priority !== null ? renderPriorityTag(row.priority, highThreshold) : '继承全局'}
                                </span>
                              </div>
                            </div>
                            {row.note && <Text type="secondary" style={{ fontSize: 12 }}>备注：{row.note}</Text>}
                            <div className="admin-record-card-foot">
                              <span />
                              <Space size={8}>
                                {row.has_rule && (
                                  <Popconfirm title={`清除「${row.group_name}」的自定义规则？`} onConfirm={() => void handleDeleteGroupRule(row)}>
                                    <Button danger size="small" icon={<DeleteOutlined />}>恢复默认</Button>
                                  </Popconfirm>
                                )}
                                <Button size="small" type="primary" ghost icon={<EditOutlined />} onClick={() => openGroupModal(row)}>
                                  设置
                                </Button>
                              </Space>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </Spin>
                ) : (
                  <Table
                    rowKey="group_id"
                    size="small"
                    className="model-calls-table"
                    columns={groupRuleColumns}
                    dataSource={groupRules}
                    loading={configLoading}
                    pagination={false}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无用户组，请先在「用户组」页面创建" /> }}
                    scroll={{ x: 1000 }}
                  />
                )}
              </Card>
            ),
          },
          {
            key: 'users',
            label: isCompact
              ? `用户 (${configuredUserCount}/${totalUserCount})`
              : `用户规则与优先级（${configuredUserCount}/${totalUserCount}）`,
            children: (
              <Card className="admin-modern-card">
                <div className="model-calls-filter-top" style={{ marginBottom: 14 }}>
                  <Input
                    allowClear
                    prefix={<SearchOutlined style={{ opacity: 0.5 }} />}
                    placeholder="搜索账号、姓名、用户组或备注"
                    style={{ flex: isCompact ? '1 1 100%' : '0 1 280px' }}
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value)
                      setUserRulePage(1)
                    }}
                  />
                  <Select
                    style={{ width: isCompact ? '100%' : 160 }}
                    value={userFilterMode}
                    onChange={(v) => {
                      setUserFilterMode(v)
                      setUserRulePage(1)
                    }}
                    options={[
                      { value: 'all', label: '全部用户' },
                      { value: 'custom', label: '仅已配置覆盖' },
                      { value: 'high', label: '仅高优先级' },
                    ]}
                  />
                </div>
                {isCompact ? (
                  <Spin spinning={configLoading}>
                    {paginatedUsers.length === 0 ? (
                      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无匹配的用户" />
                    ) : (
                      <div className="admin-card-list" aria-label="用户并发与优先级规则">
                        {paginatedUsers.map((row) => (
                          <article className="admin-record-card" key={row.user_id}>
                            <div className="admin-record-card-head">
                              <div className="admin-record-card-title">
                                <span>{row.display_name || row.username}</span>
                                {row.role === 'admin' && <Tag color="geekblue" style={{ marginInlineEnd: 0 }}>管理员</Tag>}
                                {!row.is_active && <Tag color="default" style={{ marginInlineEnd: 0 }}>停用</Tag>}
                              </div>
                              <Space size={4}>
                                {renderPriorityTag(row.effective_priority, highThreshold)}
                                <Tag color={SOURCE_BADGE[row.effective_priority_source].color} style={{ marginInlineEnd: 0, fontSize: 10.5, paddingInline: 4 }}>
                                  {SOURCE_BADGE[row.effective_priority_source].text}
                                </Tag>
                              </Space>
                            </div>
                            <div className="admin-record-card-meta">
                              <span className="model-calls-mono">{row.username}</span>
                              <span>{row.group_names.length > 0 ? row.group_names.join('、') : '未分组'}</span>
                            </div>
                            <div className="admin-record-metrics">
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">对话并发</span>
                                <span className="admin-record-metric-val">
                                  {renderEffectiveCell(row.effective_max_concurrent_runs, row.effective_max_concurrent_runs_source)}
                                </span>
                              </div>
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">每分启动</span>
                                <span className="admin-record-metric-val">
                                  {renderEffectiveCell(row.effective_starts_per_minute, row.effective_starts_per_minute_source)}
                                </span>
                              </div>
                              <div className="admin-record-metric">
                                <span className="admin-record-metric-label">生图并发</span>
                                <span className="admin-record-metric-val">
                                  {renderEffectiveCell(row.effective_max_concurrent_image_generations, row.effective_max_concurrent_image_generations_source)}
                                </span>
                              </div>
                            </div>
                            {row.note && <Text type="secondary" style={{ fontSize: 12 }}>备注：{row.note}</Text>}
                            <div className="admin-record-card-foot">
                              {row.has_rule ? <Tag color="purple" style={{ marginInlineEnd: 0 }}>已个人覆盖</Tag> : <span />}
                              <Space size={8}>
                                {row.has_rule && (
                                  <Popconfirm title={`清除「${row.display_name || row.username}」的个人覆盖？`} onConfirm={() => void handleDeleteUserRule(row)}>
                                    <Button danger size="small" icon={<DeleteOutlined />}>恢复默认</Button>
                                  </Popconfirm>
                                )}
                                <Button size="small" type="primary" ghost icon={<EditOutlined />} onClick={() => openUserModal(row)}>
                                  设置
                                </Button>
                              </Space>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                    {filteredUsers.length > userRulePageSize && (
                      <div className="model-calls-pagination-wrap">
                        <Pagination
                          simple
                          current={userRulePage}
                          pageSize={userRulePageSize}
                          total={filteredUsers.length}
                          onChange={(nextPage, nextSize) => {
                            setUserRulePage(nextPage)
                            if (nextSize) setUserRulePageSize(nextSize)
                          }}
                        />
                      </div>
                    )}
                  </Spin>
                ) : (
                  <Table
                    rowKey="user_id"
                    size="small"
                    className="model-calls-table"
                    columns={userRuleColumns}
                    dataSource={filteredUsers}
                    loading={configLoading}
                    pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (c) => `共 ${c} 人` }}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无匹配的用户" /> }}
                    scroll={{ x: 960 }}
                  />
                )}
              </Card>
            ),
          },
        ]}
      />

      <Modal
        title={editingGroup ? `用户组并发规则：${editingGroup.group_name}` : '用户组并发规则'}
        open={!!editingGroup}
        width={isCompact ? 'calc(100vw - 24px)' : 560}
        centered
        onCancel={() => setEditingGroup(null)}
        onOk={() => void handleSaveGroup()}
        confirmLoading={savingGroup}
        okText="保存"
        cancelText="取消"
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 14, fontSize: 12 }}>
          留空表示不限制（组总上限）或继承全局默认（成员上限与优先级）。
        </Text>
        <Form form={groupForm} layout="vertical">
          <div className="concurrency-modal-grid">
            <Form.Item name="group_max_concurrent_runs" label="组总 AI 对话并发上限">
              <InputNumber min={1} max={500} placeholder="不限" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="member_max_concurrent_runs" label="成员单人对话并发上限">
              <InputNumber min={1} max={100} placeholder="继承全局" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="member_starts_per_minute" label="成员每分钟启动上限">
              <InputNumber min={1} max={600} placeholder="继承全局" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="group_max_concurrent_image_generations" label="组总生图并发上限">
              <InputNumber min={1} max={500} placeholder="不限" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="member_max_concurrent_image_generations" label="成员单人生图并发上限">
              <InputNumber min={1} max={100} placeholder="继承全局" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="priority" label="组成员默认优先级（1~100）">
              <InputNumber min={1} max={100} placeholder="继承全局" style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Space wrap size={6} style={{ marginBottom: 14 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>快捷优先级：</Text>
            {PRIORITY_PRESETS.map((preset) => (
              <Button key={preset.value} size="small" onClick={() => groupForm.setFieldValue('priority', preset.value)}>
                {preset.label}
              </Button>
            ))}
            <Button size="small" onClick={() => groupForm.setFieldValue('priority', null)}>继承全局</Button>
          </Space>
          <Form.Item name="note" label="备注">
            <Input maxLength={256} placeholder="可选，记录配额原因" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingUser ? `用户并发与优先级：${editingUser.display_name || editingUser.username}` : '用户并发与优先级'}
        open={!!editingUser}
        width={isCompact ? 'calc(100vw - 24px)' : 540}
        centered
        onCancel={() => setEditingUser(null)}
        onOk={() => void handleSaveUser()}
        confirmLoading={savingUser}
        okText="保存"
        cancelText="取消"
      >
        <Text type="secondary" style={{ display: 'block', marginBottom: 14, fontSize: 12 }}>
          个人规则优先级高于所属用户组与全局默认；留空表示自动继承。当前高优先级阈值：{highThreshold}。
        </Text>
        <Form form={userForm} layout="vertical">
          <div className="concurrency-modal-grid">
            <Form.Item name="max_concurrent_runs" label="单人 AI 对话并发上限">
              <InputNumber min={1} max={100} placeholder="继承组/全局" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="starts_per_minute" label="每分钟启动次数上限">
              <InputNumber min={1} max={600} placeholder="继承组/全局" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="max_concurrent_image_generations" label="单人生图并发上限">
              <InputNumber min={1} max={100} placeholder="继承组/全局" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="priority" label="个人优先级（1~100）">
              <InputNumber min={1} max={100} placeholder="继承组/全局" style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Space wrap size={6} style={{ marginBottom: 14 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>快捷优先级：</Text>
            {PRIORITY_PRESETS.map((preset) => (
              <Button key={preset.value} size="small" onClick={() => userForm.setFieldValue('priority', preset.value)}>
                {preset.label}
              </Button>
            ))}
            <Button size="small" onClick={() => userForm.setFieldValue('priority', null)}>继承</Button>
          </Space>
          <Form.Item name="note" label="备注">
            <Input maxLength={256} placeholder="可选，例如：值班主编、活动保障" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
