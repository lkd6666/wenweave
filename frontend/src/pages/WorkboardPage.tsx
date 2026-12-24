import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Card, Empty, Grid, Progress, Segmented, Skeleton, Space, Spin, Table, Tooltip, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import {
  ArrowDownOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  CloudUploadOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  ReloadOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { workboardApi } from '../api/workboard'
import { useAuthStore } from '../store/authStore'
import { appMessage } from '../theme/appFeedback'
import { useAppTheme } from '../theme/appTheme'
import type { WorkboardData, WorkboardModelRank, WorkboardPeriod, WorkboardUserRank } from '../types'

const { Title, Text } = Typography

const PERIOD_OPTIONS: Array<{ value: WorkboardPeriod; label: string }> = [
  { value: 'today', label: '今日' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'month', label: '本月' },
]

function formatCompact(value: number): string {
  const absolute = Math.abs(value)
  if (absolute < 1_000) return value.toLocaleString('zh-CN')

  const divisor = absolute >= 1_000_000 ? 1_000_000 : 1_000
  const suffix = divisor === 1_000_000 ? 'M' : 'K'
  const scaled = value / divisor
  const digits = Math.abs(scaled) >= 100 ? 0 : Math.abs(scaled) >= 10 ? 1 : 2
  return `${scaled.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')}${suffix}`
}

function formatPercent(value: number | null, digits = 1): string {
  if (value === null) return '—'
  if (value % 1 === 0) return `${value}%`
  return `${value.toFixed(digits).replace(/\.?0+$/, '')}%`
}

function ExactNumber({ value, className }: { value: number; className?: string }) {
  const compact = formatCompact(value)
  const exact = value.toLocaleString('zh-CN')
  if (compact === exact) {
    return <span className={className}>{compact}</span>
  }
  return (
    <Tooltip title={exact}>
      <span className={className}>{compact}</span>
    </Tooltip>
  )
}

function HitRatePill({ value }: { value: number | null }) {
  const tone =
    value === null ? '' : value >= 50 ? ' is-high' : value >= 20 ? ' is-mid' : ''
  return <span className={`wb-hit-pill${tone}`}>{formatPercent(value)}</span>
}

function rankBadgeClass(index: number): string {
  return index < 3 ? 'wb-rank-badge is-top' : 'wb-rank-badge'
}

export default function WorkboardPage() {
  const navigate = useNavigate()
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin')
  const { resolvedTheme } = useAppTheme()
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.md
  const [period, setPeriod] = useState<WorkboardPeriod>('30d')
  const [data, setData] = useState<WorkboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const requestSeqRef = useRef(0)

  const load = useCallback(async (nextPeriod: WorkboardPeriod = period) => {
    const seq = ++requestSeqRef.current
    setLoading(true)
    try {
      const nextData = await workboardApi.get(nextPeriod)
      if (seq !== requestSeqRef.current) return
      setData(nextData)
    } catch (error) {
      if (seq !== requestSeqRef.current) return
      appMessage.error(error instanceof ApiError ? String(error.detail) : '加载工作看板失败')
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false)
      }
    }
  }, [period])

  useEffect(() => {
    void load(period)
  }, [load, period])

  const changePeriod = (next: string | number) => {
    if (next !== 'today' && next !== '7d' && next !== '30d' && next !== 'month') return
    setPeriod(next)
  }

  const periodLabel = PERIOD_OPTIONS.find((item) => item.value === period)?.label ?? '近 30 天'
  const overview = data?.overview
  const activity = data?.tweet_activity

  const totalTokens = (overview?.input_tokens ?? 0) + (overview?.output_tokens ?? 0)
  const inputShare = totalTokens > 0 ? ((overview?.input_tokens ?? 0) * 100) / totalTokens : 0
  const outputShare = totalTokens > 0 ? ((overview?.output_tokens ?? 0) * 100) / totalTokens : 0
  const cacheHitRate = overview?.cache_hit_rate ?? 0
  const unreportedRate =
    overview && overview.model_call_count > 0
      ? (overview.usage_unreported_calls * 100) / overview.model_call_count
      : 0

  const maxModelCalls = Math.max(...(data?.model_ranking.map((item) => item.call_count) ?? [0]), 1)
  const maxUserCalls = Math.max(...(data?.user_ranking.map((item) => item.call_count) ?? [0]), 1)
  const totalModelRankCalls = overview?.model_call_count || data?.model_ranking.reduce((acc, item) => acc + item.call_count, 0) || 0

  const totalVersions = (activity?.ai_versions ?? 0) + (activity?.manual_versions ?? 0)
  const aiVersionShare = totalVersions === 0 ? 0 : ((activity?.ai_versions ?? 0) / totalVersions) * 100
  const manualVersionShare = totalVersions === 0 ? 0 : 100 - aiVersionShare

  const ringTrailColor = resolvedTheme === 'dark' ? '#2c2c2c' : '#e9edf2'
  const ringStrokeColor =
    cacheHitRate >= 50
      ? '#10b981'
      : cacheHitRate >= 20
        ? '#1677ff'
        : resolvedTheme === 'dark'
          ? '#686868'
          : '#98a2b3'

  const modelColumns: TableColumnsType<WorkboardModelRank> = useMemo(
    () => [
      {
        title: '模型',
        dataIndex: 'display_name',
        key: 'display_name',
        render: (value: string, record: WorkboardModelRank, index: number) => {
          const share = totalModelRankCalls > 0 ? (record.call_count * 100) / totalModelRankCalls : 0
          return (
            <div className="wb-rank-cell">
              <div className="wb-rank-head">
                <span className={rankBadgeClass(index)}>{index + 1}</span>
                <Tooltip title={value}>
                  <span className="wb-rank-name">{value}</span>
                </Tooltip>
                {totalModelRankCalls > 0 && (
                  <span className="wb-rank-share">{share >= 0.1 ? `${share.toFixed(1)}%` : '<0.1%'}</span>
                )}
              </div>
              <span className="wb-mini-bar is-rank" aria-hidden="true">
                <span style={{ width: `${Math.max(2, (record.call_count / maxModelCalls) * 100)}%` }} />
              </span>
            </div>
          )
        },
      },
      {
        title: '调用',
        dataIndex: 'call_count',
        key: 'call_count',
        align: 'right',
        width: 84,
        render: (value: number) => (
          <strong className="model-calls-mono">
            <ExactNumber value={value} />
          </strong>
        ),
      },
      {
        title: '输入 Token',
        dataIndex: 'input_tokens',
        key: 'input_tokens',
        align: 'right',
        width: 108,
        responsive: ['md'],
        render: (value: number) => (
          <span className="model-calls-token-in model-calls-mono" style={{ fontSize: 12 }}>
            <ArrowDownOutlined style={{ marginRight: 3 }} />
            <ExactNumber value={value} />
          </span>
        ),
      },
      {
        title: '输出 Token',
        dataIndex: 'output_tokens',
        key: 'output_tokens',
        align: 'right',
        width: 102,
        responsive: ['lg'],
        render: (value: number) => (
          <span className="model-calls-token-out model-calls-mono" style={{ fontSize: 12 }}>
            <ArrowUpOutlined style={{ marginRight: 3 }} />
            <ExactNumber value={value} />
          </span>
        ),
      },
      {
        title: '缓存读取',
        dataIndex: 'cache_read_tokens',
        key: 'cache_read_tokens',
        align: 'right',
        width: 96,
        responsive: ['xl'],
        render: (value: number) => (
          <span
            className={`model-calls-mono${value > 0 ? ' wb-cache-read-value' : ''}`}
            style={{ fontSize: 12, color: value > 0 ? undefined : 'var(--app-text-muted)' }}
          >
            <ExactNumber value={value} />
          </span>
        ),
      },
      {
        title: '命中率',
        dataIndex: 'cache_hit_rate',
        key: 'cache_hit_rate',
        align: 'right',
        width: 88,
        render: (value: number | null) => <HitRatePill value={value} />,
      },
    ],
    [maxModelCalls, totalModelRankCalls],
  )

  const userColumns: TableColumnsType<WorkboardUserRank> = useMemo(
    () => [
      {
        title: '用户',
        dataIndex: 'display_name',
        key: 'display_name',
        render: (value: string, record: WorkboardUserRank, index: number) => (
          <div className="wb-rank-cell" style={{ minWidth: 120 }}>
            <div className="wb-rank-head">
              <span className={rankBadgeClass(index)}>{index + 1}</span>
              <span className="wb-rank-name">{value}</span>
              {record.username && record.username !== value && (
                <Text type="secondary" style={{ fontSize: 11, flexShrink: 0 }}>@{record.username}</Text>
              )}
            </div>
            <span className="wb-mini-bar is-user" aria-hidden="true">
              <span style={{ width: `${Math.max(2, (record.call_count / maxUserCalls) * 100)}%` }} />
            </span>
          </div>
        ),
      },
      {
        title: '调用',
        dataIndex: 'call_count',
        key: 'call_count',
        align: 'right',
        width: 72,
        render: (value: number) => (
          <strong className="model-calls-mono">
            <ExactNumber value={value} />
          </strong>
        ),
      },
      {
        title: '输入',
        dataIndex: 'input_tokens',
        key: 'input_tokens',
        align: 'right',
        width: 82,
        responsive: ['md'],
        render: (value: number) => <ExactNumber value={value} className="model-calls-mono" />,
      },
      {
        title: '命中率',
        dataIndex: 'cache_hit_rate',
        key: 'cache_hit_rate',
        align: 'right',
        width: 80,
        render: (value: number | null) => <HitRatePill value={value} />,
      },
    ],
    [maxUserCalls],
  )

  return (
    <div className="admin-page admin-modern-page wb-page">
      <header className="admin-modern-header">
        <div className="admin-modern-header-title">
          <Title level={4} style={{ margin: 0 }}>工作看板</Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {periodLabel}的模型调用、缓存效率与推文创作概览{isAdmin ? '（全站视角）' : ''}
          </Text>
        </div>
        <div className="admin-modern-header-actions">
          <div className="wb-period-control">
            <Segmented<WorkboardPeriod>
              value={period}
              options={PERIOD_OPTIONS}
              onChange={changePeriod}
              size={isCompact ? 'small' : 'middle'}
            />
            <Tooltip title="刷新数据">
              <Button
                type="text"
                size={isCompact ? 'small' : 'middle'}
                aria-label="刷新工作看板"
                icon={<ReloadOutlined />}
                loading={loading}
                onClick={() => void load()}
              />
            </Tooltip>
          </div>
          {isAdmin && (
            <Tooltip title={isCompact ? '实时监控' : undefined}>
              <Button
                size={isCompact ? 'small' : 'middle'}
                icon={<ThunderboltOutlined />}
                aria-label="实时监控"
                onClick={() => navigate('/admin/concurrency')}
              >
                {isCompact ? '监控' : '实时监控'}
              </Button>
            </Tooltip>
          )}
        </div>
      </header>

      {loading && !data ? (
        <Card className="admin-modern-card">
          <Skeleton active paragraph={{ rows: 10 }} />
        </Card>
      ) : !data || !overview || !activity ? (
        <Card className="admin-modern-card">
          <Empty description="暂无可展示的工作数据" style={{ paddingBlock: 36 }} />
        </Card>
      ) : (
        <Spin spinning={loading}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="wb-hero" aria-label="模型调用指标">
            <div className="wb-hero-primary">
              <div className="wb-hero-eyebrow">
                <span>模型调用总量</span>
                <span className="ui-pill">{periodLabel}</span>
              </div>
              <Tooltip title={`${overview.model_call_count.toLocaleString('zh-CN')} 次对话模型调用`}>
                <strong className="wb-hero-total">{formatCompact(overview.model_call_count)}</strong>
              </Tooltip>
              <div className="wb-hero-meta">
                <span>
                  累计 Token <strong style={{ color: 'var(--app-text)', fontWeight: 500 }}>{formatCompact(totalTokens)}</strong>
                </span>
                {overview.model_call_count > 0 && (
                  <span>
                    均次 <strong style={{ color: 'var(--app-text)', fontWeight: 500 }}>{formatCompact(Math.round(totalTokens / overview.model_call_count))}</strong>
                  </span>
                )}
              </div>
            </div>

            <div className="wb-hero-tokens">
              <div className="wb-hero-token-col">
                <span className="wb-hero-token-label is-in">
                  <ArrowDownOutlined /> 输入 Token
                </span>
                <strong className="wb-hero-token-val">
                  <ExactNumber value={overview.input_tokens} />
                </strong>
                <span className="wb-mini-bar is-in" aria-hidden="true">
                  <span style={{ width: `${inputShare}%` }} />
                </span>
                <Text type="secondary" style={{ fontSize: 11.5 }}>
                  占比 {totalTokens > 0 ? `${inputShare.toFixed(1)}%` : '—'}
                </Text>
              </div>
              <div className="wb-hero-token-col">
                <span className="wb-hero-token-label is-out">
                  <ArrowUpOutlined /> 输出 Token
                </span>
                <strong className="wb-hero-token-val">
                  <ExactNumber value={overview.output_tokens} />
                </strong>
                <span className="wb-mini-bar is-out" aria-hidden="true">
                  <span style={{ width: `${outputShare}%` }} />
                </span>
                <Text type="secondary" style={{ fontSize: 11.5 }}>
                  占比 {totalTokens > 0 ? `${outputShare.toFixed(1)}%` : '—'}
                </Text>
              </div>
            </div>

            <div className="wb-hero-cache">
              <Progress
                type="circle"
                percent={Number(cacheHitRate.toFixed(1))}
                size={isCompact ? 64 : 96}
                strokeWidth={6}
                strokeColor={ringStrokeColor}
                trailColor={ringTrailColor}
                format={() => (
                  <span className="model-calls-mono" style={{ fontSize: isCompact ? 12.5 : 15, fontWeight: 600, color: 'var(--app-text)' }}>
                    {formatPercent(overview.cache_hit_rate)}
                  </span>
                )}
              />
              <div className="wb-hero-cache-text">
                <span className="wb-hero-cache-title">缓存命中率</span>
                <span className="wb-hero-cache-sub">
                  {overview.cache_read_tokens > 0
                    ? `已复用 ${formatCompact(overview.cache_read_tokens)} Token`
                    : '暂无缓存命中'}
                </span>
              </div>
            </div>
          </section>

          <section className="model-calls-kpi-grid" aria-label="使用补充指标">
            <div className="model-calls-kpi-card kpi-tone-blue">
              <div className="model-calls-kpi-head">
                <span className="model-calls-kpi-label">活跃用户</span>
                <span className="model-calls-kpi-icon"><TeamOutlined /></span>
              </div>
              <strong className="model-calls-kpi-value">
                <ExactNumber value={overview.active_users} />
              </strong>
              <span className="model-calls-kpi-sub">
                活跃创作者 {formatCompact(activity.active_creators)} 人
              </span>
            </div>

            <div className="model-calls-kpi-card kpi-tone-emerald">
              <div className="model-calls-kpi-head">
                <span className="model-calls-kpi-label">缓存读取</span>
                <span className="model-calls-kpi-icon"><DatabaseOutlined /></span>
              </div>
              <strong className="model-calls-kpi-value">
                <ExactNumber value={overview.cache_read_tokens} />
              </strong>
              <span className="model-calls-kpi-sub">
                占总输入 {formatPercent(overview.cache_hit_rate)}
              </span>
            </div>

            <div className="model-calls-kpi-card kpi-tone-violet">
              <div className="model-calls-kpi-head">
                <span className="model-calls-kpi-label">缓存写入</span>
                <span className="model-calls-kpi-icon"><CloudUploadOutlined /></span>
              </div>
              <strong className="model-calls-kpi-value">
                <ExactNumber value={overview.cache_write_tokens} />
              </strong>
              <span className="model-calls-kpi-sub">
                提示词前缀创建总量
              </span>
            </div>

            <div className="model-calls-kpi-card kpi-tone-amber">
              <div className="model-calls-kpi-head">
                <span className="model-calls-kpi-label">未上报用量</span>
                <span className="model-calls-kpi-icon"><WarningOutlined /></span>
              </div>
              <strong className="model-calls-kpi-value">
                <ExactNumber value={overview.usage_unreported_calls} />
              </strong>
              <span className="model-calls-kpi-sub">
                {overview.usage_unreported_calls === 0
                  ? '用量上报完整'
                  : `占总调用 ${unreportedRate.toFixed(1)}%`}
              </span>
            </div>
          </section>

          <section className="wb-data-grid">
            <Card
              size="small"
              className="admin-modern-card"
              title={
                <Space size={8}>
                  <span>模型调用排行</span>
                  {data.model_ranking.length > 0 && (
                    <span className="ui-count">{data.model_ranking.length}</span>
                  )}
                </Space>
              }
              extra={
                isAdmin && (
                  <Button
                    type="link"
                    size="small"
                    style={{ paddingInline: 0 }}
                    onClick={() => navigate('/admin/model-calls')}
                  >
                    请求日志 <ArrowRightOutlined />
                  </Button>
                )
              }
            >
              {isCompact ? (
                data.model_ranking.length === 0 ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前权限下暂无模型调用" />
                ) : (
                  <div className="admin-card-list" aria-label="模型调用排行">
                    {data.model_ranking.map((record, index) => {
                      const share = totalModelRankCalls > 0 ? (record.call_count * 100) / totalModelRankCalls : 0
                      return (
                        <article className="admin-record-card" key={record.model_id}>
                          <div className="admin-record-card-head">
                            <div className="admin-record-card-title">
                              <span className={rankBadgeClass(index)}>{index + 1}</span>
                              <span className="wb-rank-name">{record.display_name}</span>
                            </div>
                            <strong className="model-calls-mono" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                              {formatCompact(record.call_count)} 次
                            </strong>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="wb-mini-bar is-rank" style={{ marginTop: 0 }} aria-hidden="true">
                              <span style={{ width: `${Math.max(2, (record.call_count / maxModelCalls) * 100)}%` }} />
                            </span>
                            {totalModelRankCalls > 0 && (
                              <span className="wb-rank-share">{share >= 0.1 ? `${share.toFixed(1)}%` : '<0.1%'}</span>
                            )}
                          </div>
                          <div className="admin-record-metrics">
                            <div className="admin-record-metric">
                              <span className="admin-record-metric-label">输入 Token</span>
                              <span className="admin-record-metric-val model-calls-mono">
                                {formatCompact(record.input_tokens)}
                              </span>
                            </div>
                            <div className="admin-record-metric">
                              <span className="admin-record-metric-label">输出 Token</span>
                              <span className="admin-record-metric-val model-calls-mono">
                                {formatCompact(record.output_tokens)}
                              </span>
                            </div>
                            <div className="admin-record-metric">
                              <span className="admin-record-metric-label">缓存 / 命中</span>
                              <span className="admin-record-metric-val model-calls-mono">
                                {formatCompact(record.cache_read_tokens)} · {formatPercent(record.cache_hit_rate)}
                              </span>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )
              ) : (
                <Table
                  size="small"
                  className="model-calls-table"
                  columns={modelColumns}
                  dataSource={data.model_ranking}
                  rowKey="model_id"
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前权限下暂无模型调用" /> }}
                />
              )}
            </Card>

            <div className="wb-side-stack">
              <Card
                size="small"
                className="admin-modern-card"
                title={
                  <Space size={8}>
                    <span>用户调用排行</span>
                    {data.user_ranking.length > 0 && (
                      <span className="ui-count">{data.user_ranking.length}</span>
                    )}
                  </Space>
                }
              >
                {isCompact ? (
                  data.user_ranking.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前权限下暂无用户调用" />
                  ) : (
                    <div className="admin-card-list" aria-label="用户调用排行">
                      {data.user_ranking.map((record, index) => (
                        <article className="admin-record-card" key={record.user_id ?? `deleted-${record.display_name}`}>
                          <div className="admin-record-card-head">
                            <div className="admin-record-card-title">
                              <span className={rankBadgeClass(index)}>{index + 1}</span>
                              <span className="wb-rank-name">{record.display_name}</span>
                              {record.username && record.username !== record.display_name && (
                                <Text type="secondary" style={{ fontSize: 11, fontWeight: 400 }}>@{record.username}</Text>
                              )}
                            </div>
                            <strong className="model-calls-mono" style={{ fontSize: 13 }}>
                              {formatCompact(record.call_count)} 次
                            </strong>
                          </div>
                          <span className="wb-mini-bar is-user" aria-hidden="true">
                            <span style={{ width: `${Math.max(2, (record.call_count / maxUserCalls) * 100)}%` }} />
                          </span>
                          <div className="admin-record-metrics">
                            <div className="admin-record-metric">
                              <span className="admin-record-metric-label">输入</span>
                              <span className="admin-record-metric-val model-calls-mono">{formatCompact(record.input_tokens)}</span>
                            </div>
                            <div className="admin-record-metric">
                              <span className="admin-record-metric-label">输出</span>
                              <span className="admin-record-metric-val model-calls-mono">{formatCompact(record.output_tokens)}</span>
                            </div>
                            <div className="admin-record-metric">
                              <span className="admin-record-metric-label">命中率</span>
                              <span className="admin-record-metric-val">
                                <HitRatePill value={record.cache_hit_rate} />
                              </span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )
                ) : (
                  <Table
                    size="small"
                    className="model-calls-table"
                    columns={userColumns}
                    dataSource={data.user_ranking}
                    rowKey={(row) => row.user_id ?? `deleted-${row.display_name}`}
                    pagination={false}
                    scroll={{ x: 'max-content' }}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前权限下暂无用户调用" /> }}
                  />
                )}
              </Card>

              <Card
                size="small"
                className="admin-modern-card"
                aria-label="推文创作活动"
                title={
                  <Space size={6}>
                    <FileTextOutlined style={{ color: 'var(--app-text-muted)', fontSize: 13 }} />
                    <span>推文创作活动</span>
                  </Space>
                }
                extra={
                  <Button
                    type="link"
                    size="small"
                    style={{ paddingInline: 0 }}
                    onClick={() => navigate('/workbench')}
                  >
                    推文工作台 <ArrowRightOutlined />
                  </Button>
                }
              >
                <div className="wb-activity-matrix">
                  <div className="wb-activity-tiles">
                    <div className="wb-activity-tile">
                      <span>推文总数</span>
                      <strong><ExactNumber value={activity.total_documents} /></strong>
                    </div>
                    <div className="wb-activity-tile">
                      <span>本期新建</span>
                      <strong><ExactNumber value={activity.created_documents} /></strong>
                    </div>
                    <div className="wb-activity-tile">
                      <span>活跃创作者</span>
                      <strong><ExactNumber value={activity.active_creators} /></strong>
                    </div>
                  </div>
                  <div className="wb-activity-tiles cols-2">
                    <div className="wb-activity-tile">
                      <span>AI 协作版本</span>
                      <strong><ExactNumber value={activity.ai_versions} /></strong>
                    </div>
                    <div className="wb-activity-tile">
                      <span>手动与恢复版本</span>
                      <strong><ExactNumber value={activity.manual_versions} /></strong>
                    </div>
                  </div>
                </div>
                <div
                  className="wb-version-track"
                  role="img"
                  aria-label={`AI 版本占 ${aiVersionShare.toFixed(0)}%，手动与恢复版本占 ${manualVersionShare.toFixed(0)}%`}
                >
                  <span className="wb-version-track-ai" style={{ width: `${aiVersionShare}%` }} />
                </div>
                <div className="wb-version-legend">
                  <span>
                    <i className="wb-version-dot is-ai" />
                    AI 版本 · {formatCompact(activity.ai_versions)}
                    {totalVersions > 0 ? ` (${aiVersionShare.toFixed(0)}%)` : ''}
                  </span>
                  <span>
                    <i className="wb-version-dot is-manual" />
                    手动与恢复 · {formatCompact(activity.manual_versions)}
                    {totalVersions > 0 ? ` (${manualVersionShare.toFixed(0)}%)` : ''}
                  </span>
                </div>
              </Card>
            </div>
          </section>
          </div>
        </Spin>
      )}
    </div>
  )
}
