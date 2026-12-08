import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Radio,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  CheckCircleOutlined,
  FilterOutlined,
  GlobalOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { ApiError } from '../../api/client'
import {
  operationLogsApi,
  type ClientIpDiagnostics,
  type ClientIpSettings,
  type ClientIpSettingsUpdate,
  type OperationLogQuery,
} from '../../api/operationLogs'
import { usersApi } from '../../api/users'
import type { OperationLog, OperationLogStatus, User } from '../../types'

const { Title, Text } = Typography

const statusOptions: Array<{ value: OperationLogStatus; label: string }> = [
  { value: 'succeeded', label: '成功' },
  { value: 'failed', label: '失败' },
  { value: 'cancelled', label: '已取消' },
]

const resourceOptions = [
  ['document', '文档'],
  ['document_import', '文档导入'],
  ['document_group', '文档分组'],
  ['chat_run', 'AI 对话'],
  ['chat_session', '对话会话'],
  ['wechat_draft', '公众号草稿'],
  ['wechat_account', '公众号账号'],
  ['user', '用户'],
  ['user_group', '用户组'],
  ['account', '账号安全'],
  ['ai_provider', 'AI 供应商'],
  ['ai_model', 'AI 模型'],
  ['storage', '存储'],
  ['article_typography_settings', '正文排版'],
  ['theme', '主题'],
  ['theme_generation', '主题生成'],
  ['theme_reference_asset', '主题参考图'],
  ['theme_version', '主题版本'],
  ['template', '模板'],
  ['concurrency', '并发设置'],
  ['image_generation', 'AI 图片任务'],
  ['system_settings', '系统网络设置'],
  ['api_route', '系统接口'],
].map(([value, label]) => ({ value, label }))

const actionLabels: Record<string, string> = {
  'auth.login': '登录',
  'auth.refresh': '刷新登录会话',
  'account.password.change': '修改密码',
  'document.create': '创建文档',
  'document.update': '编辑文档信息',
  'document.content.update': '保存文档内容',
  'document.delete': '删除文档',
  'document.version.restore': '恢复文档版本',
  'document.version.copy': '复制文档版本',
  'document.ai.revert': '撤销 AI 修改',
  'document.message.restore': '恢复对话版本',
  'document.import.complete': '完成文档导入',
  'document.import.upload': '导入文件上传',
  'document.link_import.preview': '预览链接导入',
  'document.link_import.capture.create': '创建浏览器链接采集',
  'document.link_import.capture.complete': '上传浏览器链接采集',
  'document.link_import.complete': '完成链接导入',
  'document.link_import.create': '创建链接导入',
  'document.link_import.delete': '删除链接导入',
  'document.image.upload': '上传文档图片',
  'document.wechat_cover.upload': '上传公众号封面',
  'chat.run': 'AI 对话执行',
  'chat.run.cancel_request': '请求停止 AI 对话',
  'chat.session.create': '创建对话',
  'chat.session.update': '编辑对话',
  'chat.session.archive': '归档对话',
  'chat.session.restore': '恢复对话',
  'chat.context.truncate': '截断对话上下文',
  'chat.context.restore': '恢复对话上下文',
  'chat.context.compact': '压缩对话上下文',
  'typography_settings.update': '更新正文排版设置',
  'wechat.draft.push': '推送公众号草稿',
  'theme.reference_asset.upload': '上传主题参考图',
  'theme.generation.create': '创建主题生成任务',
  'theme.generation.cancel': '取消主题生成任务',
  'theme.generation.save': '保存主题生成结果',
  'theme.version.publish': '发布主题版本',
  'network.client_ip_settings.update': '更新真实 IP 解析配置',
  'concurrency.settings.update': '更新全局并发设置',
  'concurrency.group_rule.update': '更新用户组并发规则',
  'concurrency.group_rule.delete': '清除用户组并发规则',
  'concurrency.user_rule.update': '更新用户并发与优先级',
  'concurrency.user_rule.delete': '清除用户并发规则',
  'concurrency.agent_run.cancel': '管理员强制停止 AI 对话',
  'concurrency.image_generation.cancel': '管理员停止 AI 图片任务',
}

function actionLabel(action: string) {
  return actionLabels[action] ?? action
}

function resourceLabel(resourceType: string) {
  return resourceOptions.find((item) => item.value === resourceType)?.label ?? (resourceType || '系统')
}

function statusTag(status: OperationLogStatus) {
  const item = statusOptions.find((option) => option.value === status)
  return (
    <Tag
      color={status === 'succeeded' ? 'green' : status === 'failed' ? 'red' : 'orange'}
      style={{ marginInlineEnd: 0 }}
    >
      {item?.label ?? status}
    </Tag>
  )
}

const statusPills: Array<{ value: OperationLogStatus | undefined; label: string }> = [
  { value: undefined, label: '全部' },
  { value: 'succeeded', label: '成功' },
  { value: 'failed', label: '失败' },
  { value: 'cancelled', label: '已取消' },
]

function toIso(value: unknown): string | undefined {
  return value && typeof (value as { toISOString?: unknown }).toISOString === 'function'
    ? (value as { toISOString: () => string }).toISOString()
    : undefined
}

export default function AdminOperationLogsPage() {
  const [form] = Form.useForm()
  const [ipForm] = Form.useForm<ClientIpSettingsUpdate>()
  const [logs, setLogs] = useState<OperationLog[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [activeFilters, setActiveFilters] = useState<OperationLogQuery>({})
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [selected, setSelected] = useState<OperationLog | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [ipModalOpen, setIpModalOpen] = useState(false)
  const [ipLoading, setIpLoading] = useState(false)
  const [ipSaving, setIpSaving] = useState(false)
  const [ipSettings, setIpSettings] = useState<ClientIpSettings | null>(null)
  const [ipDiagnostics, setIpDiagnostics] = useState<ClientIpDiagnostics | null>(null)
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg

  const load = async (nextPage = page, filters = activeFilters, nextPageSize = pageSize) => {
    setLoading(true)
    try {
      const result = await operationLogsApi.list({ ...filters, page: nextPage, page_size: nextPageSize })
      setLogs(result.items)
      setTotal(result.total)
      setPage(result.page)
      setPageSize(result.page_size)
    } catch (err) {
      message.error(err instanceof ApiError ? String(err.detail) : '加载操作日志失败')
    } finally {
      setLoading(false)
    }
  }

  const [searchParams, setSearchParams] = useSearchParams()
  const selectedClientIpMode = Form.useWatch('client_ip_mode', ipForm) ?? 'proxy'

  useEffect(() => {
    void load(1, {}, 20)
    void usersApi.list().then(setUsers).catch(() => undefined)
  }, [])

  useEffect(() => {
    if (searchParams.get('openIp') === '1') {
      setIpModalOpen(true)
      void loadIpPanel()
      const next = new URLSearchParams(searchParams)
      next.delete('openIp')
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const submit = (values: Record<string, unknown>) => {
    const filters: OperationLogQuery = {
      actor_user_id: values.actor_user_id as number | undefined,
      action: values.action ? String(values.action).trim() : undefined,
      resource_type: values.resource_type ? String(values.resource_type) : undefined,
      status: values.status as OperationLogStatus | undefined,
      document_id: values.document_id ? Number(values.document_id) : undefined,
      client_ip: values.client_ip ? String(values.client_ip).trim() : undefined,
      keyword: values.keyword ? String(values.keyword).trim() : undefined,
      started_at: toIso(values.started_at),
      ended_at: toIso(values.ended_at),
    }
    setActiveFilters(filters)
    void load(1, filters)
  }

  const reset = () => {
    form.resetFields()
    setActiveFilters({})
    void load(1, {})
  }

  const handleSelectStatusPill = (nextStatus: OperationLogStatus | undefined) => {
    form.setFieldValue('status', nextStatus)
    const nextFilters: OperationLogQuery = { ...activeFilters, status: nextStatus }
    setActiveFilters(nextFilters)
    void load(1, nextFilters)
  }

  const activeAdvancedCount = useMemo(() => {
    let count = 0
    if (activeFilters.actor_user_id) count += 1
    if (activeFilters.resource_type) count += 1
    if (activeFilters.document_id) count += 1
    if (activeFilters.client_ip) count += 1
    if (activeFilters.action) count += 1
    if (activeFilters.started_at) count += 1
    if (activeFilters.ended_at) count += 1
    return count
  }, [activeFilters])

  const hasAnyFilter = Boolean(activeFilters.status || activeFilters.keyword || activeAdvancedCount > 0)

  const loadIpPanel = async () => {
    setIpLoading(true)
    try {
      const [settingsData, diagData] = await Promise.all([
        operationLogsApi.getIpSettings(),
        operationLogsApi.getIpDiagnostics(),
      ])
      setIpSettings(settingsData)
      setIpDiagnostics(diagData)
      ipForm.setFieldsValue({
        override_enabled: settingsData.override_enabled,
        client_ip_mode: settingsData.override_enabled
          ? settingsData.client_ip_mode
          : settingsData.env_client_ip_mode || 'proxy',
        trusted_proxy_cidrs: settingsData.override_enabled
          ? settingsData.trusted_proxy_cidrs
          : settingsData.trusted_proxy_cidrs || settingsData.env_trusted_proxy_cidrs,
        trusted_client_ip_headers: settingsData.override_enabled
          ? settingsData.trusted_client_ip_headers
          : settingsData.trusted_client_ip_headers || settingsData.env_trusted_client_ip_headers,
        trusted_proxy_hops: settingsData.override_enabled
          ? settingsData.trusted_proxy_hops
          : settingsData.trusted_proxy_hops || settingsData.env_trusted_proxy_hops,
        xff_fallback: settingsData.override_enabled
          ? settingsData.xff_fallback
          : settingsData.env_xff_fallback || 'right_untrusted',
        trusted_cdn_proxies: settingsData.override_enabled
          ? settingsData.trusted_cdn_proxies
          : settingsData.trusted_cdn_proxies || settingsData.env_trusted_cdn_proxies,
        cdn_origin_verify_token: '',
        clear_cdn_origin_verify_token: false,
      })
    } catch (err) {
      message.error(err instanceof ApiError ? String(err.detail) : '加载真实 IP 诊断失败')
    } finally {
      setIpLoading(false)
    }
  }

  const openIpModal = () => {
    setIpModalOpen(true)
    void loadIpPanel()
  }

  const applyAliyunDcdnPreset = () => {
    const existingRaw = String(ipForm.getFieldValue('trusted_proxy_cidrs') || '').trim()
    const existingList = existingRaw ? existingRaw.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean) : []
    const baseList = ['127.0.0.1/32', '::1/128', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16']
    const merged: string[] = []
    for (const item of [...existingList, ...baseList]) {
      if (!merged.includes(item)) merged.push(item)
    }
    ipForm.setFieldsValue({
      override_enabled: true,
      client_ip_mode: 'proxy',
      trusted_proxy_cidrs: merged.join(','),
      trusted_client_ip_headers: 'Ali-CDN-Real-IP,CF-Connecting-IP',
      trusted_proxy_hops: 1,
      xff_fallback: 'right_untrusted',
    })
    message.info('已填充「DCDN → 雷池 WAF → Nginx（proxy 模式）」推荐预设，请核对后点击保存')
  }

  const applyCdnVerifyPreset = () => {
    ipForm.setFieldsValue({
      override_enabled: true,
      client_ip_mode: 'cdn',
      trusted_client_ip_headers: 'Ali-CDN-Real-IP,CF-Connecting-IP',
      clear_cdn_origin_verify_token: false,
    })
    message.info('已切换为「CDN 私有回源头验证（cdn 模式）」，请填写或生成密钥并同步到阿里云 DCDN 回源头 X-CDN-Origin-Verify')
  }

  const generateOriginVerifyToken = () => {
    const bytes = new Uint8Array(32)
    window.crypto.getRandomValues(bytes)
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    ipForm.setFieldsValue({ cdn_origin_verify_token: token, clear_cdn_origin_verify_token: false })
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(token).then(
        () => message.success('已生成 64 位随机密钥并复制到剪贴板，请配置到 DCDN 回源头 X-CDN-Origin-Verify'),
        () => message.success('已生成 64 位随机密钥，请复制后配置到 DCDN 回源头 X-CDN-Origin-Verify'),
      )
    } else {
      message.success('已生成 64 位随机密钥，请复制后配置到 DCDN 回源头 X-CDN-Origin-Verify')
    }
  }

  const saveIpSettings = async () => {
    const values = await ipForm.validateFields()
    setIpSaving(true)
    try {
      const tokenInput = String(values.cdn_origin_verify_token || '').trim()
      await operationLogsApi.updateIpSettings({
        override_enabled: Boolean(values.override_enabled),
        client_ip_mode: values.client_ip_mode === 'cdn' ? 'cdn' : 'proxy',
        trusted_proxy_cidrs: String(values.trusted_proxy_cidrs || '').trim(),
        trusted_client_ip_headers: String(values.trusted_client_ip_headers || '').trim(),
        trusted_proxy_hops: Number(values.trusted_proxy_hops || 0),
        xff_fallback: values.xff_fallback === 'leftmost' ? 'leftmost' : 'right_untrusted',
        trusted_cdn_proxies: String(values.trusted_cdn_proxies || '').trim(),
        cdn_origin_verify_token: tokenInput || undefined,
        clear_cdn_origin_verify_token: Boolean(values.clear_cdn_origin_verify_token),
      })
      message.success('真实 IP 解析配置已保存并立即生效')
      await loadIpPanel()
    } catch (err) {
      message.error(err instanceof ApiError ? String(err.detail) : '保存真实 IP 配置失败')
    } finally {
      setIpSaving(false)
    }
  }

  const openDetail = async (item: OperationLog) => {
    setSelected(item)
    setDetailLoading(true)
    try {
      setSelected(await operationLogsApi.get(item.id))
    } catch (err) {
      message.error(err instanceof ApiError ? String(err.detail) : '加载日志详情失败')
    } finally {
      setDetailLoading(false)
    }
  }

  const columns: ColumnsType<OperationLog> = [
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 172,
      render: (value: string) => <span className="model-calls-mono model-calls-time">{new Date(value).toLocaleString()}</span>,
    },
    {
      title: '操作者',
      key: 'actor',
      width: 140,
      render: (_, item) => <span style={{ fontWeight: 500 }}>{item.actor_display_name || item.actor_username || '未知用户'}</span>,
    },
    { title: '操作', dataIndex: 'action', key: 'action', width: 176, render: actionLabel },
    {
      title: '对象',
      key: 'resource',
      width: 210,
      ellipsis: true,
      render: (_, item) => (
        <span>
          {resourceLabel(item.resource_type)}
          {item.resource_name ? `：${item.resource_name}` : item.resource_id ? ` #${item.resource_id}` : ''}
        </span>
      ),
    },
    { title: '结果', dataIndex: 'status', key: 'status', width: 88, render: statusTag },
    {
      title: '客户端 IP',
      dataIndex: 'client_ip',
      key: 'client_ip',
      width: 138,
      render: (value: string) => <span className="model-calls-mono">{value || '—'}</span>,
    },
    { title: '摘要', dataIndex: 'summary', key: 'summary', ellipsis: true, render: (v: string) => v || '—' },
    {
      title: '详情',
      key: 'detail',
      width: 68,
      fixed: 'right',
      render: (_, item) => <Button type="link" size="small" style={{ paddingInline: 0 }} onClick={() => void openDetail(item)}>查看</Button>,
    },
  ]

  const ipTrustedOk = Boolean(ipDiagnostics && (ipDiagnostics.peer_trusted || ipDiagnostics.cdn_origin_verify_matched))
  const detailSpan = isCompact ? 1 : 2

  return (
    <div className="admin-page admin-modern-page">
      <div className="admin-modern-header">
        <div className="admin-modern-header-title">
          <Title level={4} style={{ margin: 0 }}>操作日志</Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            审计系统关键操作记录，支持按操作者、对象、结果与真实客户端 IP 检索与诊断
          </Text>
        </div>
        <div className="admin-modern-header-actions">
          <Button icon={<GlobalOutlined />} onClick={openIpModal}>
            {isCompact ? 'IP 诊断配置' : '真实 IP 诊断与配置'}
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => void load()} loading={loading}>刷新</Button>
        </div>
      </div>

      <Card size="small" className="admin-modern-card">
        <Form form={form} layout="vertical" onFinish={submit} className="admin-log-filters">
          <Form.Item name="status" hidden><Input /></Form.Item>
          <div className="model-calls-filter-top">
            <div className="model-calls-status-pills" role="tablist" aria-label="按结果筛选">
              {statusPills.map((pill) => {
                const isActive = activeFilters.status === pill.value
                return (
                  <button
                    key={pill.value ?? 'all'}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`model-calls-status-pill${isActive ? ' is-active' : ''}`}
                    onClick={() => handleSelectStatusPill(pill.value)}
                  >
                    {pill.label}
                  </button>
                )
              })}
            </div>
            <div className="model-calls-search-row">
              <Form.Item name="keyword" style={{ marginBottom: 0, flex: '1 1 200px', maxWidth: isCompact ? '100%' : 300 }}>
                <Input
                  allowClear
                  placeholder="搜索操作者、对象或摘要"
                  onPressEnter={() => form.submit()}
                  suffix={
                    <Button
                      type="text"
                      size="small"
                      icon={<SearchOutlined />}
                      onClick={() => form.submit()}
                      aria-label="查询"
                    />
                  }
                />
              </Form.Item>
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
              {hasAnyFilter && <Button onClick={reset}>重置</Button>}
            </div>
          </div>

          <div
            className="admin-oplog-filter-grid"
            style={{
              display: showAdvancedFilters ? undefined : 'none',
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px dashed var(--app-border)',
            }}
          >
            <Form.Item name="actor_user_id" label="操作者" style={{ marginBottom: 4 }}>
              <Select allowClear showSearch optionFilterProp="label" placeholder="全部操作者" options={users.map((user) => ({ value: user.id, label: user.display_name || user.username }))} />
            </Form.Item>
            <Form.Item name="resource_type" label="对象类型" style={{ marginBottom: 4 }}>
              <Select allowClear showSearch optionFilterProp="label" placeholder="全部对象类型" options={resourceOptions} />
            </Form.Item>
            <Form.Item name="document_id" label="文档 ID" style={{ marginBottom: 4 }}>
              <Input inputMode="numeric" allowClear placeholder="例如 42" />
            </Form.Item>
            <Form.Item name="client_ip" label="客户端 IP" style={{ marginBottom: 4 }}>
              <Input allowClear placeholder="例如 203.0.113.8" />
            </Form.Item>
            <Form.Item name="action" label="动作代码" style={{ marginBottom: 4 }}>
              <Input allowClear placeholder="例如 document.content.update" />
            </Form.Item>
            <Form.Item name="started_at" label="开始时间" style={{ marginBottom: 4 }}>
              <DatePicker showTime format="YYYY-MM-DD HH:mm" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="ended_at" label="结束时间" style={{ marginBottom: 4 }}>
              <DatePicker showTime format="YYYY-MM-DD HH:mm" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label=" " style={{ marginBottom: 4 }}>
              <Space style={{ width: '100%' }}>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>应用筛选</Button>
                <Button onClick={reset}>重置</Button>
              </Space>
            </Form.Item>
          </div>
        </Form>
      </Card>

      <Card size="small" className="admin-modern-card">
        <div className="model-calls-table-toolbar">
          <Text type="secondary" style={{ fontSize: 12 }}>
            共 <strong style={{ color: 'var(--app-text)' }}>{total.toLocaleString()}</strong> 条操作记录
          </Text>
        </div>
        {isCompact ? (
          <Spin spinning={loading}>
            {logs.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无符合条件的操作日志" style={{ paddingBlock: 28 }} />
            ) : (
              <div className="admin-card-list" aria-label="操作日志列表">
                {logs.map((item) => (
                  <article className="admin-record-card" key={item.id}>
                    <div className="admin-record-card-head">
                      <div className="admin-record-card-title">
                        <span>{actionLabel(item.action)}</span>
                      </div>
                      {statusTag(item.status)}
                    </div>
                    <div className="admin-record-card-badges">
                      <Tag color="blue" style={{ marginInlineEnd: 0 }}>
                        {resourceLabel(item.resource_type)}
                        {item.resource_name ? `：${item.resource_name}` : item.resource_id ? ` #${item.resource_id}` : ''}
                      </Tag>
                    </div>
                    {(item.summary || item.error_summary) && (
                      <div
                        style={{
                          fontSize: 12.5,
                          lineHeight: 1.5,
                          color: item.status === 'failed' && item.error_summary ? '#dc2626' : 'var(--app-text-secondary)',
                          wordBreak: 'break-word',
                        }}
                      >
                        {item.summary || item.error_summary}
                      </div>
                    )}
                    <div className="admin-record-card-meta">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <UserOutlined style={{ fontSize: 11, opacity: 0.7 }} />
                        {item.actor_display_name || item.actor_username || '未知用户'}
                      </span>
                      <span className="model-calls-mono">{item.client_ip || '无 IP'}</span>
                    </div>
                    <div className="admin-record-card-foot">
                      <span className="model-calls-mono model-calls-time">{new Date(item.created_at).toLocaleString()}</span>
                      <Button size="small" type="primary" ghost onClick={() => void openDetail(item)}>详情</Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Spin>
        ) : (
          <Table
            rowKey="id"
            size="small"
            className="model-calls-table"
            columns={columns}
            dataSource={logs}
            loading={loading}
            pagination={false}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无符合条件的操作日志" /> }}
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
              void load(resolvedSize === pageSize ? nextPage : 1, activeFilters, resolvedSize)
            }}
          />
        </div>
      </Card>

      <Drawer
        title={selected ? `操作日志详情 #${selected.id}` : '操作日志详情'}
        size={isCompact ? '100%' : 600}
        open={!!selected}
        onClose={() => setSelected(null)}
        loading={detailLoading}
      >
        {selected && (
          <Descriptions column={isCompact ? 1 : 2} size="small" bordered>
            <Descriptions.Item label="时间">
              <span className="model-calls-mono">{new Date(selected.created_at).toLocaleString()}</span>
            </Descriptions.Item>
            <Descriptions.Item label="结果">{statusTag(selected.status)}</Descriptions.Item>
            <Descriptions.Item label="操作者">{selected.actor_display_name || selected.actor_username || '未知用户'}</Descriptions.Item>
            <Descriptions.Item label="客户端 IP">
              <span className="model-calls-mono">{selected.client_ip || '—'}</span>
            </Descriptions.Item>
            <Descriptions.Item label="操作" span={detailSpan}>
              {actionLabel(selected.action)}{' '}
              <Text type="secondary" className="model-calls-mono" style={{ fontSize: 12 }}>({selected.action})</Text>
            </Descriptions.Item>
            <Descriptions.Item label="对象" span={detailSpan}>
              {resourceLabel(selected.resource_type)}
              {selected.resource_name ? `：${selected.resource_name}` : selected.resource_id ? ` #${selected.resource_id}` : ''}
            </Descriptions.Item>
            <Descriptions.Item label="摘要" span={detailSpan}>{selected.summary || '—'}</Descriptions.Item>
            {selected.error_summary && (
              <Descriptions.Item label="错误摘要" span={detailSpan}>
                <Text type="danger">{selected.error_summary}</Text>
              </Descriptions.Item>
            )}
            {selected.document_id && <Descriptions.Item label="文档 ID">{selected.document_id}</Descriptions.Item>}
            {selected.session_id && <Descriptions.Item label="会话 ID">{selected.session_id}</Descriptions.Item>}
            <Descriptions.Item label="请求 ID" span={detailSpan}>
              <span className="model-calls-mono" style={{ wordBreak: 'break-all' }}>{selected.request_id || '—'}</span>
            </Descriptions.Item>
            <Descriptions.Item label="User-Agent" span={detailSpan}>
              <span className="operation-log-user-agent">{selected.user_agent || '—'}</span>
            </Descriptions.Item>
            {Object.keys(selected.details).length > 0 && (
              <Descriptions.Item label="附加信息" span={detailSpan}>
                <pre className="operation-log-details">{JSON.stringify(selected.details, null, 2)}</pre>
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>

      <Modal
        title="真实客户端 IP 诊断与配置（DCDN / WAF / 反代）"
        open={ipModalOpen}
        width={isCompact ? 'calc(100vw - 24px)' : 700}
        centered
        onCancel={() => setIpModalOpen(false)}
        onOk={() => void saveIpSettings()}
        confirmLoading={ipSaving}
        okText="保存并立即生效"
        cancelText="关闭"
      >
        <Space direction="vertical" size={14} style={{ width: '100%' }}>
          {ipDiagnostics && (
            <Card
              size="small"
              className="admin-modern-card"
              title="本次请求实时诊断"
              extra={
                <Button size="small" icon={<ReloadOutlined />} loading={ipLoading} onClick={() => void loadIpPanel()}>
                  重新检测
                </Button>
              }
            >
              <div className={`admin-ip-diag-hero${ipTrustedOk ? '' : ' is-warn'}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  {ipTrustedOk ? (
                    <CheckCircleOutlined style={{ fontSize: 22, color: '#059669', flex: 'none' }} />
                  ) : (
                    <WarningOutlined style={{ fontSize: 22, color: '#d97706', flex: 'none' }} />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div className="model-calls-mono" style={{ fontSize: isCompact ? 16 : 19, fontWeight: 700, lineHeight: 1.25 }}>
                      {ipDiagnostics.resolved_ip || '—'}
                    </div>
                    <Text type="secondary" style={{ fontSize: 11.5 }}>
                      当前解析到的客户端 IP · {ipTrustedOk ? '代理/回源校验已通过' : '直连来源未信任，请核对下方策略'}
                    </Text>
                  </div>
                </div>
                <Space size={6} wrap>
                  <Tag color={ipTrustedOk ? 'blue' : 'orange'} style={{ marginInlineEnd: 0 }}>
                    {ipDiagnostics.matched_source}
                  </Tag>
                  <Tag style={{ marginInlineEnd: 0 }}>
                    {ipDiagnostics.effective_client_ip_mode === 'cdn' ? 'cdn 模式' : 'proxy 模式'}
                  </Tag>
                </Space>
              </div>

              <Descriptions column={isCompact ? 1 : 2} size="small" bordered>
                <Descriptions.Item label="直连 TCP 来源">
                  <span className="model-calls-mono">{ipDiagnostics.peer_ip || '—'}</span>{' '}
                  <Tag color={ipDiagnostics.peer_trusted ? 'success' : 'error'} style={{ marginInlineEnd: 0 }}>
                    {ipDiagnostics.peer_trusted ? '已信任' : '未信任'}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label="当前生效配置">
                  {ipDiagnostics.effective_source === 'database' ? '在线配置覆盖' : '环境变量 (.env)'}
                </Descriptions.Item>
                <Descriptions.Item label={<span className="model-calls-mono">x-cdn-origin-verify</span>} span={detailSpan}>
                  {ipDiagnostics.cdn_origin_verify_matched ? (
                    <Tag color="success">已收到且校验通过</Tag>
                  ) : ipDiagnostics.cdn_origin_verify_present ? (
                    <Tag color="error">已收到但与配置密钥不匹配</Tag>
                  ) : (
                    <span className="model-calls-mono">（未收到）</span>
                  )}{' '}
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {ipDiagnostics.effective_cdn_origin_verify_configured ? '（后端已配置验证密钥，不回显明文）' : '（后端未配置验证密钥）'}
                  </Text>
                </Descriptions.Item>
                {Object.entries(ipDiagnostics.headers).map(([headerKey, headerVal]) => (
                  <Descriptions.Item key={headerKey} label={<span className="model-calls-mono">{headerKey}</span>} span={detailSpan}>
                    <span className="model-calls-mono" style={{ wordBreak: 'break-all' }}>{headerVal || '（未收到）'}</span>
                  </Descriptions.Item>
                ))}
              </Descriptions>
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {ipDiagnostics.suggestions.map((tip, idx) => (
                  <Alert key={idx} type={ipTrustedOk ? 'info' : 'warning'} showIcon message={tip} />
                ))}
              </div>
            </Card>
          )}

          <Card
            size="small"
            className="admin-modern-card"
            title="在线解析策略（热生效）"
            extra={
              <Space size={6} wrap>
                <Button size="small" type="dashed" onClick={applyAliyunDcdnPreset}>
                  预设：DCDN → 雷池 (proxy)
                </Button>
                <Button size="small" type="dashed" onClick={applyCdnVerifyPreset}>
                  预设：私有头直连 (cdn)
                </Button>
              </Space>
            }
            loading={ipLoading && !ipSettings}
          >
            <Form form={ipForm} layout="vertical">
              <Form.Item
                name="override_enabled"
                label="启用在线配置覆盖 .env"
                valuePropName="checked"
                extra={
                  ipSettings
                    ? `.env 当前：MODE=${ipSettings.env_client_ip_mode}，CIDRS="${ipSettings.env_trusted_proxy_cidrs || '空'}"，HEADERS="${ipSettings.env_trusted_client_ip_headers || '空'}"，XFF=${ipSettings.env_xff_fallback}，HOPS=${ipSettings.env_trusted_proxy_hops}，私钥头=${ipSettings.env_cdn_origin_verify_configured ? '已配置' : '未配置'}`
                    : undefined
                }
              >
                <Switch checkedChildren="在线覆盖" unCheckedChildren="使用 .env" />
              </Form.Item>
              <Form.Item
                name="client_ip_mode"
                label="解析模式（参考 xuankenew SecurityRequest）"
                extra={
                  selectedClientIpMode === 'cdn'
                    ? 'cdn 模式：仅接受已验证 CDN 来源（官方 CIDR 或 X-CDN-Origin-Verify 私有头）的权威 CDN 头，绝不读取通用 X-Real-IP / X-Forwarded-For。'
                    : 'proxy 模式：信任直连 Nginx / 雷池反代后优先读权威 CDN 头，未命中再回落 X-Forwarded-For；若配置了 X-CDN-Origin-Verify 且校验通过，也可安全放行权威 CDN 头。'
                }
              >
                <Radio.Group optionType="button" buttonStyle="solid" size={isCompact ? 'small' : 'middle'}>
                  <Radio.Button value="proxy">{isCompact ? 'proxy 反代' : 'proxy（经雷池 / Nginx 反代）'}</Radio.Button>
                  <Radio.Button value="cdn">{isCompact ? 'cdn 权威头' : 'cdn（CDN 直连 / 仅权威头）'}</Radio.Button>
                </Radio.Group>
              </Form.Item>
              {selectedClientIpMode === 'proxy' ? (
                <Form.Item
                  name="trusted_proxy_cidrs"
                  label="受信任反代 IP / CIDR（逗号分隔）"
                  extra="填写 Uvicorn 直连的 Nginx 与雷池 WAF 出口地址/网段（禁止 0.0.0.0/0）。注意：Uvicorn 启动命令需加 --no-proxy-headers。"
                >
                  <Input placeholder="例如 127.0.0.1/32,::1/128,172.16.0.0/12" />
                </Form.Item>
              ) : (
                <Form.Item
                  name="trusted_cdn_proxies"
                  label="受信任 CDN 回源 CIDR（可选，逗号分隔）"
                  extra="可填写阿里云 DCDN / Cloudflare 官方回源网段；不想维护动态 CIDR 时可留空并改用下方私有回源头验证密钥。"
                >
                  <Input placeholder="留空则使用下方 X-CDN-Origin-Verify 密钥校验" />
                </Form.Item>
              )}
              <Form.Item
                name="trusted_client_ip_headers"
                label="受信任真实 IP 请求头（按优先级逗号分隔）"
                extra="默认 Ali-CDN-Real-IP,CF-Connecting-IP。请勿把 X-Real-IP 排在首位，以免宝塔默认 proxy_set_header X-Real-IP $remote_addr 覆盖成 DCDN IP。"
              >
                <Input placeholder="Ali-CDN-Real-IP,CF-Connecting-IP" />
              </Form.Item>
              {selectedClientIpMode === 'proxy' && (
                <div className="concurrency-modal-grid">
                  <Form.Item
                    name="xff_fallback"
                    label="X-Forwarded-For 回退策略"
                    extra="未命中上方专用头时生效"
                  >
                    <Select
                      options={[
                        { value: 'right_untrusted', label: '从右跳过可信代理 + 跳数（推荐）' },
                        { value: 'leftmost', label: '取最左侧有效 IP（与 xuankenew 一致）' },
                      ]}
                    />
                  </Form.Item>
                  <Form.Item
                    name="trusted_proxy_hops"
                    label="额外跳过 CDN 回源跳数（0~10）"
                    extra="单层 DCDN 设为 1"
                  >
                    <InputNumber min={0} max={10} style={{ width: '100%' }} />
                  </Form.Item>
                </div>
              )}
              <Form.Item
                name="cdn_origin_verify_token"
                label={
                  <Space size={8}>
                    <span>私有回源验证密钥（X-CDN-Origin-Verify，免维护 CIDR）</span>
                    {ipSettings?.cdn_origin_verify_configured && <Tag color="green">已加密保存</Tag>}
                  </Space>
                }
                extra="在阿里云 DCDN「回源 HTTP 请求头」添加 X-CDN-Origin-Verify: <相同密钥>（至少 16 位，建议点击生成 64 位随机值）。留空保存则保留现有密钥。"
              >
                <Space.Compact style={{ width: '100%' }}>
                  <Input.Password
                    placeholder={ipSettings?.cdn_origin_verify_configured ? '已配置（留空不修改，输入新值将覆盖）' : '可选：输入或点击右侧生成随机密钥'}
                    autoComplete="new-password"
                  />
                  <Button onClick={generateOriginVerifyToken}>生成随机密钥</Button>
                </Space.Compact>
              </Form.Item>
              {ipSettings?.cdn_origin_verify_configured && (
                <Form.Item name="clear_cdn_origin_verify_token" valuePropName="checked" style={{ marginTop: -8 }}>
                  <Checkbox>保存时清空已保存的私有回源验证密钥</Checkbox>
                </Form.Item>
              )}
            </Form>
          </Card>
        </Space>
      </Modal>
    </div>
  )
}
