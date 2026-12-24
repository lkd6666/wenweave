import { memo, useCallback, useEffect, useMemo, useRef, useState, type Ref } from 'react'
import { formatBeijingTime } from '../utils/beijingTime'
import { Alert, Button, Checkbox, Drawer, Empty, Form, Grid, Input, List, Modal, Popconfirm, Radio, Segmented, Select, Spin, Tag, Tooltip, Typography } from 'antd'
import { FriendlyErrorAlert } from './FriendlyErrorAlert'
import { ArrowLeftOutlined, CopyOutlined, HistoryOutlined, RollbackOutlined, SwapOutlined } from '@ant-design/icons'
import { documentGroupsApi } from '../api/documentGroups'
import { documentsApi } from '../api/documents'
import type { DocumentVersionCopyPayload } from '../api/documents'
import { ApiError } from '../api/client'
import { useOperationScope } from '../hooks/useOperationScope'
import { appMessage } from '../theme/appFeedback'
import type { DocumentDetail, DocumentGroup, DocumentVersionDetail, DocumentVersionSource, DocumentVersionSummary, VisibilitySettings, VisibilityTargets } from '../types'
import { frameDocumentWithNewWindowLinks, SANDBOX_SAME_ORIGIN_ALLOW_NEW_WINDOW } from '../utils/frameLinks'
import './ResourcePanelsPolish.css'

const { Text, Title } = Typography

const VERSION_CACHE_LIMIT = 20
const MAX_LCS_CELLS = 1_200_000

interface VersionHistoryDrawerProps {
  documentId: number
  open: boolean
  refreshToken: number
  restoreDisabled?: boolean
  copyDisabled?: boolean
  copyDefaults: { group_id: number | null } & VisibilitySettings
  onClose: () => void
  onRestored: (document: DocumentDetail) => void | Promise<void>
  onCopied: (document: DocumentDetail) => void | Promise<void>
}

const sourceLabels: Record<DocumentVersionSource, string> = {
  initial: '初始版本',
  manual: '手动保存',
  ai: 'AI 编辑',
  restore: '恢复版本',
}

const sourceColors: Record<DocumentVersionSource, string> = {
  initial: 'blue',
  manual: 'green',
  ai: 'purple',
  restore: 'orange',
}

function formatTime(value: string) {
  return formatBeijingTime(value, 'YYYY/MM/DD HH:mm')
}

function versionPreviewDocument(html: string): string {
  const content = html.trim()
  if (!content) {
    return '<!doctype html><html><body><p style="color:#98a2b3;text-align:center;margin-top:48px;">此版本没有内容</p></body></html>'
  }
  if (/^\s*(?:<!doctype|<html[\s>])/i.test(content)) return frameDocumentWithNewWindowLinks(content)
  return frameDocumentWithNewWindowLinks(`<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;padding:16px 12px 32px;background:#fff;color:#1f2937;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-size:15px;line-height:2;word-break:break-word}img,table{max-width:100%;height:auto}</style>
</head><body>${content}</body></html>`)
}

function copyTitle(version: DocumentVersionSummary): string {
  const suffix = ` - v${version.version_number} 副本`
  return `${version.title.slice(0, Math.max(0, 256 - suffix.length))}${suffix}`
}

type ComparisonSide = 'left' | 'right'
type ComparisonViewMode = 'visual' | 'diff'

export interface VersionDiffLine {
  kind: 'same' | 'add' | 'del'
  text: string
}

const BLOCK_TAGS = new Set([
  'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DIV', 'DL', 'DT',
  'FIGCAPTION', 'FIGURE', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'HEADER', 'HR', 'LI', 'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'TR', 'UL',
])

export function extractVersionReadableLines(html: string): string[] {
  const content = html.trim()
  if (!content) return []
  if (typeof DOMParser === 'undefined') {
    return content
      .replace(/<(?:br|\/p|\/div|\/section|\/li|\/h[1-6]|\/tr|\/blockquote)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
  }
  const doc = new DOMParser().parseFromString(content, 'text/html')
  doc.querySelectorAll('script, style, noscript').forEach((node) => node.remove())
  const lines: string[] = []
  let buffer = ''
  const flush = () => {
    const normalized = buffer.replace(/\s+/g, ' ').trim()
    if (normalized) lines.push(normalized)
    buffer = ''
  }
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      buffer += node.textContent ?? ''
      return
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return
    const element = node as Element
    const tag = element.tagName.toUpperCase()
    if (tag === 'BR') {
      flush()
      return
    }
    const isBlock = BLOCK_TAGS.has(tag)
    if (isBlock) flush()
    for (const child of Array.from(element.childNodes)) walk(child)
    if (isBlock) flush()
  }
  if (doc.body) walk(doc.body)
  flush()
  return lines
}

export function computeVersionLineDiff(oldLines: string[], newLines: string[]): VersionDiffLine[] {
  const n = oldLines.length
  const m = newLines.length
  if (n === 0 && m === 0) return []
  if (n === 0) return newLines.map((text) => ({ kind: 'add', text }))
  if (m === 0) return oldLines.map((text) => ({ kind: 'del', text }))

  // Trim shared prefix and suffix to keep DP matrix tiny on typical edits
  let prefix = 0
  while (prefix < n && prefix < m && oldLines[prefix] === newLines[prefix]) prefix += 1
  let suffix = 0
  while (
    suffix < n - prefix
    && suffix < m - prefix
    && oldLines[n - 1 - suffix] === newLines[m - 1 - suffix]
  ) {
    suffix += 1
  }

  const head: VersionDiffLine[] = oldLines.slice(0, prefix).map((text) => ({ kind: 'same', text }))
  const tail: VersionDiffLine[] = oldLines.slice(n - suffix).map((text) => ({ kind: 'same', text }))
  const a = oldLines.slice(prefix, n - suffix)
  const b = newLines.slice(prefix, m - suffix)

  if (a.length === 0 && b.length === 0) return [...head, ...tail]
  if (a.length === 0) return [...head, ...b.map((text) => ({ kind: 'add' as const, text })), ...tail]
  if (b.length === 0) return [...head, ...a.map((text) => ({ kind: 'del' as const, text })), ...tail]

  // Fallback for huge diffs so the UI never freezes
  if (a.length * b.length > MAX_LCS_CELLS) {
    return [
      ...head,
      ...a.map((text) => ({ kind: 'del' as const, text })),
      ...b.map((text) => ({ kind: 'add' as const, text })),
      ...tail,
    ]
  }

  const rows = a.length + 1
  const cols = b.length + 1
  const dp = new Uint32Array(rows * cols)
  for (let i = a.length - 1; i >= 0; i -= 1) {
    const rowOffset = i * cols
    const nextRowOffset = (i + 1) * cols
    for (let j = b.length - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1
      } else {
        const down = dp[nextRowOffset + j]
        const right = dp[rowOffset + j + 1]
        dp[rowOffset + j] = down >= right ? down : right
      }
    }
  }

  const middle: VersionDiffLine[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      middle.push({ kind: 'same', text: a[i] })
      i += 1
      j += 1
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
      middle.push({ kind: 'del', text: a[i] })
      i += 1
    } else {
      middle.push({ kind: 'add', text: b[j] })
      j += 1
    }
  }
  while (i < a.length) {
    middle.push({ kind: 'del', text: a[i] })
    i += 1
  }
  while (j < b.length) {
    middle.push({ kind: 'add', text: b[j] })
    j += 1
  }

  return [...head, ...middle, ...tail]
}

function countReadableChars(lines: string[]): number {
  return lines.reduce((sum, line) => sum + line.replace(/\s+/g, '').length, 0)
}

function getFrameScrollElement(frame: HTMLIFrameElement | null): HTMLElement | null {
  const document = frame?.contentDocument
  return (document?.scrollingElement ?? document?.documentElement ?? document?.body) as HTMLElement | null
}

function getMaxScrollTop(element: HTMLElement): number {
  return Math.max(0, element.scrollHeight - element.clientHeight)
}

const VersionPreview = memo(function VersionPreview({
  versionId,
  versionNumber,
  html,
  iframeRef,
  onLoad,
}: {
  versionId: number
  versionNumber: number
  html: string
  iframeRef?: Ref<HTMLIFrameElement>
  onLoad?: () => void
}) {
  const srcDoc = useMemo(() => versionPreviewDocument(html), [html])
  return (
    <iframe
      key={versionId}
      ref={iframeRef}
      className="version-html-preview-frame"
      title={`版本 v${versionNumber} 排版预览`}
      sandbox={SANDBOX_SAME_ORIGIN_ALLOW_NEW_WINDOW}
      srcDoc={srcDoc}
      onLoad={onLoad}
    />
  )
})

function versionOptionLabel(version: DocumentVersionSummary) {
  return (
    <span className="version-comparison-option">
      <strong className="version-comparison-option-number">v{version.version_number}</strong>
      <time className="version-comparison-option-time" dateTime={version.created_at}>
        {formatTime(version.created_at)}
      </time>
      <span className="version-comparison-option-title">{version.title || sourceLabels[version.source]}</span>
    </span>
  )
}

function VersionComparisonModal({
  open,
  versions,
  initialLeftId,
  initialRightId,
  onClose,
  loadVersion,
}: {
  open: boolean
  versions: DocumentVersionSummary[]
  initialLeftId: number | null
  initialRightId: number | null
  onClose: () => void
  loadVersion: (versionId: number) => Promise<DocumentVersionDetail>
}) {
  const [leftVersionId, setLeftVersionId] = useState<number | null>(null)
  const [rightVersionId, setRightVersionId] = useState<number | null>(null)
  const [leftVersion, setLeftVersion] = useState<DocumentVersionDetail | null>(null)
  const [rightVersion, setRightVersion] = useState<DocumentVersionDetail | null>(null)
  const [leftLoading, setLeftLoading] = useState(false)
  const [rightLoading, setRightLoading] = useState(false)
  const [leftError, setLeftError] = useState('')
  const [rightError, setRightError] = useState('')
  const [syncScroll, setSyncScroll] = useState(true)
  const [viewMode, setViewMode] = useState<ComparisonViewMode>('visual')
  const leftFrameRef = useRef<HTMLIFrameElement>(null)
  const rightFrameRef = useRef<HTMLIFrameElement>(null)
  const syncScrollRef = useRef(true)
  const scrollCleanupRef = useRef<Record<ComparisonSide, (() => void) | null>>({ left: null, right: null })
  const syncLockRef = useRef<ComparisonSide | null>(null)
  const clearSyncLockFrameRef = useRef<number | null>(null)

  useEffect(() => {
    if (!open) return
    setLeftVersionId(initialLeftId)
    setRightVersionId(initialRightId)
    setSyncScroll(true)
    setViewMode('visual')
    setLeftError('')
    setRightError('')
  }, [initialLeftId, initialRightId, open])

  // 独立加载左侧版本，单侧切换不清空右侧
  useEffect(() => {
    if (!open || leftVersionId === null) return
    if (leftVersion?.id === leftVersionId) {
      setLeftLoading(false)
      setLeftError('')
      return
    }
    let active = true
    setLeftLoading(true)
    setLeftError('')
    void loadVersion(leftVersionId)
      .then((detail) => {
        if (active) setLeftVersion(detail)
      })
      .catch((err) => {
        if (active) setLeftError(err instanceof ApiError ? String(err.detail) : '加载左侧版本失败')
      })
      .finally(() => {
        if (active) setLeftLoading(false)
      })
    return () => { active = false }
  }, [leftVersion?.id, leftVersionId, loadVersion, open])

  // 独立加载右侧版本，单侧切换不清空左侧
  useEffect(() => {
    if (!open || rightVersionId === null) return
    if (rightVersion?.id === rightVersionId) {
      setRightLoading(false)
      setRightError('')
      return
    }
    let active = true
    setRightLoading(true)
    setRightError('')
    void loadVersion(rightVersionId)
      .then((detail) => {
        if (active) setRightVersion(detail)
      })
      .catch((err) => {
        if (active) setRightError(err instanceof ApiError ? String(err.detail) : '加载右侧版本失败')
      })
      .finally(() => {
        if (active) setRightLoading(false)
      })
    return () => { active = false }
  }, [loadVersion, open, rightVersion?.id, rightVersionId])

  const cleanupFrameScroll = useCallback((side: ComparisonSide) => {
    scrollCleanupRef.current[side]?.()
    scrollCleanupRef.current[side] = null
  }, [])

  const cleanupAllFrameScroll = useCallback(() => {
    cleanupFrameScroll('left')
    cleanupFrameScroll('right')
    syncLockRef.current = null
    if (clearSyncLockFrameRef.current !== null) {
      cancelAnimationFrame(clearSyncLockFrameRef.current)
      clearSyncLockFrameRef.current = null
    }
  }, [cleanupFrameScroll])

  const bindFrameScroll = useCallback((side: ComparisonSide) => {
    cleanupFrameScroll(side)
    if (!syncScrollRef.current) return

    const sourceFrame = side === 'left' ? leftFrameRef.current : rightFrameRef.current
    const sourceScroller = getFrameScrollElement(sourceFrame)
    const sourceWindow = sourceFrame?.contentWindow
    if (!sourceScroller || !sourceWindow) return

    const targetSide: ComparisonSide = side === 'left' ? 'right' : 'left'
    const onScroll = () => {
      if (!syncScrollRef.current) return
      if (syncLockRef.current === side) {
        syncLockRef.current = null
        return
      }

      const targetFrame = targetSide === 'left' ? leftFrameRef.current : rightFrameRef.current
      const targetScroller = getFrameScrollElement(targetFrame)
      if (!targetScroller) return

      const sourceMaxScrollTop = getMaxScrollTop(sourceScroller)
      const targetMaxScrollTop = getMaxScrollTop(targetScroller)
      const progress = sourceMaxScrollTop > 0
        ? Math.min(1, Math.max(0, sourceScroller.scrollTop / sourceMaxScrollTop))
        : 0

      syncLockRef.current = targetSide
      targetScroller.scrollTop = progress * targetMaxScrollTop
      if (clearSyncLockFrameRef.current !== null) cancelAnimationFrame(clearSyncLockFrameRef.current)
      clearSyncLockFrameRef.current = requestAnimationFrame(() => {
        if (syncLockRef.current === targetSide) syncLockRef.current = null
        clearSyncLockFrameRef.current = null
      })
    }

    sourceWindow.addEventListener('scroll', onScroll, { passive: true })
    scrollCleanupRef.current[side] = () => sourceWindow.removeEventListener('scroll', onScroll)
  }, [cleanupFrameScroll])

  useEffect(() => {
    syncScrollRef.current = syncScroll && viewMode === 'visual'
    if (!open || !syncScroll || viewMode !== 'visual') {
      cleanupAllFrameScroll()
      return
    }

    bindFrameScroll('left')
    bindFrameScroll('right')
    return cleanupAllFrameScroll
  }, [bindFrameScroll, cleanupAllFrameScroll, leftVersion?.id, open, rightVersion?.id, syncScroll, viewMode])

  const options = versions.map((version) => ({ value: version.id, label: versionOptionLabel(version) }))
  const chooseLeft = (versionId: number) => {
    setLeftVersionId(versionId)
    if (versionId === rightVersionId) setRightVersionId(versions.find((version) => version.id !== versionId)?.id ?? null)
  }
  const chooseRight = (versionId: number) => {
    setRightVersionId(versionId)
    if (versionId === leftVersionId) setLeftVersionId(versions.find((version) => version.id !== versionId)?.id ?? null)
  }
  const swapSides = () => {
    const nextLeftId = rightVersionId
    const nextRightId = leftVersionId
    const nextLeftDetail = rightVersion
    const nextRightDetail = leftVersion
    setLeftVersionId(nextLeftId)
    setRightVersionId(nextRightId)
    setLeftVersion(nextLeftDetail)
    setRightVersion(nextRightDetail)
    setLeftError(rightError)
    setRightError(leftError)
  }

  const diffComputation = useMemo(() => {
    if (viewMode !== 'diff' || !leftVersion || !rightVersion) return null
    const oldLines = extractVersionReadableLines(leftVersion.html)
    const newLines = extractVersionReadableLines(rightVersion.html)
    const lines = computeVersionLineDiff(oldLines, newLines)
    const oldChars = countReadableChars(oldLines)
    const newChars = countReadableChars(newLines)
    const charDelta = newChars - oldChars
    let addedLines = 0
    let removedLines = 0
    for (const line of lines) {
      if (line.kind === 'add') addedLines += 1
      else if (line.kind === 'del') removedLines += 1
    }
    return { lines, oldChars, newChars, charDelta, addedLines, removedLines }
  }, [leftVersion, rightVersion, viewMode])

  const hasDiffError = leftError || rightError

  return (
    <Modal
      title="比较历史版本"
      open={open}
      onCancel={onClose}
      footer={null}
      width="min(1440px, calc(100vw - 32px))"
      className="version-comparison-modal"
      destroyOnHidden
    >
      <div className="version-comparison-selectors version-comparison-selectors-with-swap">
        <label>
          <span>左侧版本（旧）</span>
          <Select value={leftVersionId ?? undefined} options={options.map((option) => ({ ...option, disabled: option.value === rightVersionId }))} onChange={chooseLeft} />
        </label>
        <Tooltip title="互换左右版本">
          <Button aria-label="互换左右版本" icon={<SwapOutlined />} onClick={swapSides} />
        </Tooltip>
        <label>
          <span>右侧版本（新）</span>
          <Select value={rightVersionId ?? undefined} options={options.map((option) => ({ ...option, disabled: option.value === leftVersionId }))} onChange={chooseRight} />
        </label>
      </div>
      <div className="version-comparison-controls-bar">
        <Segmented<ComparisonViewMode>
          size="small"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { label: '排版并排', value: 'visual' },
            { label: '文本差异 Diff', value: 'diff' },
          ]}
        />
        {viewMode === 'visual' && (
          <Checkbox checked={syncScroll} onChange={(event) => setSyncScroll(event.target.checked)}>
            同步滚动
          </Checkbox>
        )}
      </div>
      {viewMode === 'visual' ? (
        <div className="version-comparison-layout">
          <section className="version-comparison-pane" aria-label={leftVersion ? `版本 v${leftVersion.version_number}` : '左侧版本'}>
            {leftLoading ? (
              <div className="version-history-loading"><Spin description="正在加载左侧版本…" /></div>
            ) : leftError ? (
              <FriendlyErrorAlert error={leftError} title="左侧版本加载失败" />
            ) : leftVersion ? (
              <>
                <div className="version-comparison-heading">
                  <strong>v{leftVersion.version_number}</strong>
                  <Text type="secondary">{leftVersion.title}</Text>
                </div>
                <div className="version-html-preview">
                  <VersionPreview
                    versionId={leftVersion.id}
                    versionNumber={leftVersion.version_number}
                    html={leftVersion.html}
                    iframeRef={leftFrameRef}
                    onLoad={() => bindFrameScroll('left')}
                  />
                </div>
              </>
            ) : null}
          </section>
          <section className="version-comparison-pane" aria-label={rightVersion ? `版本 v${rightVersion.version_number}` : '右侧版本'}>
            {rightLoading ? (
              <div className="version-history-loading"><Spin description="正在加载右侧版本…" /></div>
            ) : rightError ? (
              <FriendlyErrorAlert error={rightError} title="右侧版本加载失败" />
            ) : rightVersion ? (
              <>
                <div className="version-comparison-heading">
                  <strong>v{rightVersion.version_number}</strong>
                  <Text type="secondary">{rightVersion.title}</Text>
                </div>
                <div className="version-html-preview">
                  <VersionPreview
                    versionId={rightVersion.id}
                    versionNumber={rightVersion.version_number}
                    html={rightVersion.html}
                    iframeRef={rightFrameRef}
                    onLoad={() => bindFrameScroll('right')}
                  />
                </div>
              </>
            ) : null}
          </section>
        </div>
      ) : leftLoading || rightLoading ? (
        <div className="version-history-loading"><Spin description="正在计算文本差异…" /></div>
      ) : hasDiffError ? (
        <FriendlyErrorAlert error={hasDiffError} title="版本差异加载失败" />
      ) : diffComputation && leftVersion && rightVersion ? (
        <div>
          <div className="version-diff-summary">
            <Tag>v{leftVersion.version_number}：{diffComputation.oldChars} 字</Tag>
            <Tag>v{rightVersion.version_number}：{diffComputation.newChars} 字</Tag>
            <Tag color={diffComputation.charDelta > 0 ? 'green' : diffComputation.charDelta < 0 ? 'red' : 'default'}>
              字数变化：{diffComputation.charDelta > 0 ? `+${diffComputation.charDelta}` : diffComputation.charDelta} 字
            </Tag>
            <Tag color="green">+{diffComputation.addedLines} 行</Tag>
            <Tag color="red">-{diffComputation.removedLines} 行</Tag>
          </div>
          <div className="version-diff-panel" aria-label="文本差异视图">
            {diffComputation.addedLines === 0 && diffComputation.removedLines === 0 ? (
              <div className="version-diff-empty">两版纯文本内容一致（可能仅调整了排版样式、布局或图片）。</div>
            ) : diffComputation.lines.map((line, index) => (
              <div
                key={`${line.kind}-${index}`}
                className={`version-diff-line ${line.kind === 'add' ? 'is-add' : line.kind === 'del' ? 'is-del' : 'is-same'}`}
              >
                {line.kind === 'add' ? '+ ' : line.kind === 'del' ? '- ' : '  '}
                {line.text}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

function VersionCopyModal({
  version,
  defaults,
  copying,
  onCancel,
  onCreate,
}: {
  version: DocumentVersionSummary | null
  defaults: { group_id: number | null } & VisibilitySettings
  copying: boolean
  onCancel: () => void
  onCreate: (payload: DocumentVersionCopyPayload) => Promise<void>
}) {
  const open = version !== null
  const [title, setTitle] = useState('')
  const [groupId, setGroupId] = useState<number | null>(null)
  const [visibilityMode, setVisibilityMode] = useState<VisibilitySettings['visibility_mode']>('all')
  const [allowedUserIds, setAllowedUserIds] = useState<number[]>([])
  const [allowedGroupIds, setAllowedGroupIds] = useState<number[]>([])
  const [groups, setGroups] = useState<DocumentGroup[]>([])
  const [visibilityTargets, setVisibilityTargets] = useState<VisibilityTargets>({ users: [], groups: [] })
  const [optionsLoading, setOptionsLoading] = useState(false)

  useEffect(() => {
    if (!open || !version) return
    setTitle(copyTitle(version))
    setGroupId(defaults.group_id)
    setVisibilityMode(defaults.visibility_mode)
    setAllowedUserIds(defaults.allowed_user_ids)
    setAllowedGroupIds(defaults.allowed_group_ids)
  }, [defaults, open, version])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setOptionsLoading(true)
    void Promise.all([documentGroupsApi.list(), documentsApi.visibilityTargets()])
      .then(([nextGroups, nextTargets]) => {
        if (cancelled) return
        setGroups(nextGroups)
        setVisibilityTargets(nextTargets)
        setGroupId((current) => current !== null && !nextGroups.some((group) => group.id === current) ? null : current)
      })
      .catch((err) => {
        if (!cancelled) appMessage.error(err instanceof ApiError ? String(err.detail) : '加载目标文章设置失败')
      })
      .finally(() => {
        if (!cancelled) setOptionsLoading(false)
      })
    return () => { cancelled = true }
  }, [open])

  const create = async () => {
    const normalizedTitle = title.trim()
    if (!normalizedTitle) {
      appMessage.error('请输入文章标题')
      return
    }
    await onCreate({
      title: normalizedTitle,
      group_id: groupId,
      visibility_mode: visibilityMode,
      allowed_user_ids: visibilityMode === 'restricted' ? allowedUserIds : [],
      allowed_group_ids: visibilityMode === 'restricted' ? allowedGroupIds : [],
    })
  }

  return (
    <Modal
      title={version ? `从 v${version.version_number} 复制新文章` : '复制新文章'}
      open={open}
      okText="创建并打开"
      cancelText="取消"
      confirmLoading={copying}
      okButtonProps={{ disabled: optionsLoading }}
      destroyOnHidden
      onCancel={onCancel}
      onOk={() => void create()}
    >
      <Form layout="vertical">
        <Form.Item label="文章标题" required>
          <Input value={title} maxLength={256} autoFocus onChange={(event) => setTitle(event.target.value)} />
        </Form.Item>
        <Spin spinning={optionsLoading}>
          <Form.Item label="目标分组">
            <Select
              allowClear
              placeholder="不加入分组"
              value={groupId ?? undefined}
              onChange={(value) => setGroupId(value ?? null)}
              options={groups.map((group) => ({ value: group.id, label: group.name }))}
            />
          </Form.Item>
          <Form.Item label="可见范围">
            <Radio.Group
              value={visibilityMode}
              onChange={(event) => setVisibilityMode(event.target.value as VisibilitySettings['visibility_mode'])}
              optionType="button"
              buttonStyle="solid"
              options={[
                { label: '全员可见', value: 'all' },
                { label: '指定对象', value: 'restricted' },
              ]}
            />
          </Form.Item>
          {visibilityMode === 'restricted' && (
            <>
              <Form.Item label="授权用户">
                <Select
                  mode="multiple"
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="选择可见用户"
                  value={allowedUserIds}
                  onChange={setAllowedUserIds}
                  options={visibilityTargets.users.map((user) => ({
                    value: user.id,
                    label: `${user.display_name || user.username} (${user.username})`,
                    disabled: !user.is_active,
                  }))}
                />
              </Form.Item>
              <Form.Item label="授权用户组" style={{ marginBottom: 0 }}>
                <Select
                  mode="multiple"
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="选择可见用户组"
                  value={allowedGroupIds}
                  onChange={setAllowedGroupIds}
                  options={visibilityTargets.groups.map((group) => ({ value: group.id, label: group.name }))}
                />
              </Form.Item>
            </>
          )}
        </Spin>
      </Form>
    </Modal>
  )
}

/** 文档快照独立于当前草稿，恢复始终会生成新的不可变版本。 */
export default function VersionHistoryDrawer({
  documentId,
  open,
  refreshToken,
  restoreDisabled = false,
  copyDisabled = false,
  copyDefaults,
  onClose,
  onRestored,
  onCopied,
}: VersionHistoryDrawerProps) {
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg
  const [versions, setVersions] = useState<DocumentVersionSummary[]>([])
  const [selectedVersion, setSelectedVersion] = useState<DocumentVersionDetail | null>(null)
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [restoringId, setRestoringId] = useState<number | null>(null)
  const [copyVersion, setCopyVersion] = useState<DocumentVersionSummary | null>(null)
  const [copyingId, setCopyingId] = useState<number | null>(null)
  const [comparisonOpen, setComparisonOpen] = useState(false)
  const [comparisonInitialIds, setComparisonInitialIds] = useState<{ left: number | null; right: number | null }>({ left: null, right: null })
  const versionCacheRef = useRef(new Map<number, DocumentVersionDetail>())
  const ownsOperation = useOperationScope(`${documentId}:${open}`)
  const listRequestRef = useRef(0)
  const detailRequestRef = useRef(0)

  const loadVersions = useCallback(async () => {
    if (!documentId) return
    const request = ++listRequestRef.current
    const ownsRequest = () => ownsOperation() && request === listRequestRef.current
    setLoading(true)
    try {
      const result = await documentsApi.listVersions(documentId)
      if (!ownsRequest()) return
      setVersions(result)
      setSelectedVersion((current) => {
        if (current && result.some((item) => item.id === current.id)) return current
        return null
      })
    } catch (err) {
      if (!ownsRequest()) return
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载版本历史失败')
    } finally {
      if (ownsRequest()) setLoading(false)
    }
  }, [documentId, ownsOperation])

  const loadVersionDetail = useCallback(async (versionId: number) => {
    if (!documentId) throw new Error('文档不存在')
    const cache = versionCacheRef.current
    const cached = cache.get(versionId)
    if (cached) {
      cache.delete(versionId)
      cache.set(versionId, cached)
      return cached
    }
    const detail = await documentsApi.getVersion(documentId, versionId)
    if (!ownsOperation()) return detail
    cache.delete(versionId)
    cache.set(versionId, detail)
    if (cache.size > VERSION_CACHE_LIMIT) {
      const oldestKey = cache.keys().next().value
      if (oldestKey !== undefined) cache.delete(oldestKey)
    }
    return detail
  }, [documentId, ownsOperation])

  const selectVersion = useCallback(async (versionId: number, openCompactDetail = false) => {
    const request = ++detailRequestRef.current
    const ownsRequest = () => ownsOperation() && request === detailRequestRef.current
    if (selectedVersion?.id === versionId) {
      if (openCompactDetail) setMobileDetailOpen(true)
      return
    }
    setDetailLoading(true)
    try {
      const detail = await loadVersionDetail(versionId)
      if (detail && ownsRequest()) {
        setSelectedVersion(detail)
        if (openCompactDetail) setMobileDetailOpen(true)
      }
    } catch (err) {
      if (!ownsRequest()) return
      appMessage.error(err instanceof ApiError ? String(err.detail) : '加载版本内容失败')
    } finally {
      if (ownsRequest()) setDetailLoading(false)
    }
  }, [loadVersionDetail, ownsOperation, selectedVersion?.id])

  // 仅在切换文档时清空快照缓存；开关抽屉保留缓存
  useEffect(() => {
    versionCacheRef.current.clear()
    setVersions([])
    setSelectedVersion(null)
  }, [documentId])

  useEffect(() => {
    listRequestRef.current += 1
    detailRequestRef.current += 1
    setDetailLoading(false)
    setRestoringId(null)
    setCopyingId(null)
    setCopyVersion(null)
    setMobileDetailOpen(false)
  }, [ownsOperation])

  useEffect(() => {
    if (!open || !isCompact) setMobileDetailOpen(false)
  }, [isCompact, open])

  useEffect(() => {
    if (open) void loadVersions()
  }, [loadVersions, open, refreshToken])

  // 仅桌面双栏视图自动预选最新快照，避免紧凑/移动端列表态无意义拉取隐藏内容
  useEffect(() => {
    if (open && !isCompact && versions.length > 0 && !selectedVersion && !detailLoading) {
      void selectVersion(versions[0].id)
    }
  }, [detailLoading, isCompact, open, selectedVersion, selectVersion, versions])

  const restoreVersion = async (version: DocumentVersionSummary) => {
    if (!ownsOperation() || restoreDisabled) return
    setRestoringId(version.id)
    try {
      const restored = await documentsApi.restoreVersion(documentId, version.id)
      if (!ownsOperation()) return
      await onRestored(restored)
      if (!ownsOperation()) return
      appMessage.success(`已恢复到 v${version.version_number}，并创建新的恢复版本`)
      setSelectedVersion(null)
      await loadVersions()
    } catch (err) {
      if (!ownsOperation()) return
      appMessage.error(err instanceof ApiError ? String(err.detail) : '恢复版本失败')
    } finally {
      if (ownsOperation()) setRestoringId(null)
    }
  }

  const createCopy = async (payload: DocumentVersionCopyPayload) => {
    if (!copyVersion || !ownsOperation() || copyDisabled) return
    setCopyingId(copyVersion.id)
    try {
      const copied = await documentsApi.copyVersion(documentId, copyVersion.id, payload)
      if (!ownsOperation()) return
      appMessage.success(`已从 v${copyVersion.version_number} 创建新文章`)
      setCopyVersion(null)
      await onCopied(copied)
    } catch (err) {
      if (!ownsOperation()) return
      appMessage.error(err instanceof ApiError ? String(err.detail) : '创建新文章失败')
    } finally {
      if (ownsOperation()) setCopyingId(null)
    }
  }

  const closeDrawer = () => {
    if (copyingId !== null) return
    setCopyVersion(null)
    onClose()
  }

  const openComparison = () => {
    if (versions.length < 2) {
      appMessage.info('至少需要两个版本才能比较')
      return
    }
    const primary = selectedVersion
      ? versions.find((item) => item.id === selectedVersion.id) ?? versions[0]
      : versions[0]
    const secondary = versions.find((item) => item.id !== primary.id) ?? versions[1]
    // 默认左旧右新（版本号小的在左，版本号大的在右）
    const [older, newer] = primary.version_number <= secondary.version_number
      ? [primary, secondary]
      : [secondary, primary]
    setComparisonInitialIds({ left: older.id, right: newer.id })
    setComparisonOpen(true)
  }

  const selectedIsLatest = Boolean(selectedVersion && versions[0]?.id === selectedVersion.id)

  return (
    <>
      <Drawer
        title={<span><HistoryOutlined /> 版本历史</span>}
        placement="right"
        size="min(960px, 100vw)"
        open={open}
        onClose={closeDrawer}
        className="version-history-drawer"
      >
        <div className="version-history-drawer-body">
          {restoreDisabled && (
            <Alert
              type="info"
              showIcon
              banner
              title="当前正在 AI 生成或存在未保存的手动草稿，结束后即可恢复历史版本"
            />
          )}
          <div className={`version-history-layout${isCompact ? mobileDetailOpen ? ' version-history-layout-mobile-detail' : ' version-history-layout-mobile-list' : ''}`}>
            <section className="version-history-list-panel" aria-label="版本列表">
              <div className="version-history-panel-heading">
                <Text type="secondary">每次保存、AI 编辑和恢复都会保留快照</Text>
                <Tooltip title="并排比较任意两个版本">
                  <Button size="small" icon={<SwapOutlined />} disabled={versions.length < 2} onClick={openComparison}>
                    比较版本
                  </Button>
                </Tooltip>
              </div>
              {loading ? (
                <div className="version-history-loading"><Spin /></div>
              ) : versions.length === 0 ? (
                <Empty description="暂无版本快照" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : (
                <List
                  className="version-history-list"
                  dataSource={versions}
                  renderItem={(version, index) => {
                    const isSelected = selectedVersion?.id === version.id
                    const isLatest = index === 0
                    const hideRestore = isLatest && versions.length > 1
                    return (
                      <List.Item className={isSelected ? 'version-history-item version-history-item-selected' : 'version-history-item'}>
                        <button
                          type="button"
                          className="version-history-select"
                          onClick={() => void selectVersion(version.id, isCompact)}
                          aria-pressed={isSelected}
                        >
                          <span className="version-history-number">v{version.version_number}</span>
                          <span className="version-history-meta">
                            <span className="version-history-meta-head">
                              <span className="version-history-label">{version.label || sourceLabels[version.source]}</span>
                              {isLatest && <Tag color="blue">当前</Tag>}
                              <Tag color={sourceColors[version.source]}>{sourceLabels[version.source]}</Tag>
                            </span>
                            <time
                              className="version-history-time"
                              dateTime={version.created_at}
                              title={`编辑时间：${formatTime(version.created_at)}`}
                            >
                              {formatTime(version.created_at)}
                            </time>
                            <span className="version-history-author">{version.created_by?.display_name || '未知用户'}</span>
                          </span>
                        </button>
                        <span className="version-history-actions">
                          <Tooltip title={copyDisabled ? '请先结束当前生成或保存手动草稿' : '复制为新文章'}>
                            <Button
                              size="small"
                              aria-label={`从版本 v${version.version_number} 复制新文章`}
                              icon={<CopyOutlined />}
                              loading={copyingId === version.id}
                              disabled={copyDisabled || restoringId !== null || copyingId !== null}
                              onClick={() => setCopyVersion(version)}
                            />
                          </Tooltip>
                          {!hideRestore && (
                            <Popconfirm
                              title={`恢复到 v${version.version_number}？`}
                              description="当前文档会被替换，系统会额外保存一份恢复后的新版本。"
                              okText="确认恢复"
                              cancelText="取消"
                              onConfirm={() => restoreVersion(version)}
                              disabled={restoreDisabled || restoringId !== null}
                            >
                              <Tooltip title={restoreDisabled ? '请先结束当前生成或保存手动草稿' : '恢复此版本'}>
                                <Button
                                  size="small"
                                  aria-label={`恢复版本 v${version.version_number}`}
                                  icon={<RollbackOutlined />}
                                  loading={restoringId === version.id}
                                  disabled={restoreDisabled || restoringId !== null}
                                />
                              </Tooltip>
                            </Popconfirm>
                          )}
                        </span>
                      </List.Item>
                    )
                  }}
                />
              )}
            </section>
            <section className="version-history-detail-panel" aria-label="版本内容">
              {detailLoading ? (
                <div className="version-history-loading"><Spin description="加载版本内容…" /></div>
              ) : selectedVersion ? (
                <>
                  <div className="version-history-detail-heading">
                    <div className="version-history-detail-title">
                      {isCompact && (
                        <Button
                          type="text"
                          size="small"
                          className="version-history-back-button"
                          icon={<ArrowLeftOutlined />}
                          onClick={() => setMobileDetailOpen(false)}
                        >
                          返回列表
                        </Button>
                      )}
                      <div>
                        <Title level={5}>v{selectedVersion.version_number} 快照</Title>
                        <Text type="secondary">{selectedVersion.title}</Text>
                      </div>
                    </div>
                    <div className="version-history-detail-actions">
                      {selectedIsLatest && <Tag color="blue">当前</Tag>}
                      <Tag color={sourceColors[selectedVersion.source]}>{sourceLabels[selectedVersion.source]}</Tag>
                      {versions.length >= 2 && (
                        <Button size="small" icon={<SwapOutlined />} onClick={openComparison}>
                          比较版本
                        </Button>
                      )}
                      <Button
                        size="small"
                        icon={<CopyOutlined />}
                        loading={copyingId === selectedVersion.id}
                        disabled={copyDisabled || restoringId !== null || copyingId !== null}
                        onClick={() => setCopyVersion(selectedVersion)}
                      >
                        复制为新文章
                      </Button>
                      {!(selectedIsLatest && versions.length > 1) && (
                        <Popconfirm
                          title={`恢复到 v${selectedVersion.version_number}？`}
                          description="当前文档会被替换，系统会额外保存一份恢复后的新版本。"
                          okText="确认恢复"
                          cancelText="取消"
                          onConfirm={() => restoreVersion(selectedVersion)}
                          disabled={restoreDisabled || restoringId !== null}
                        >
                          <Button
                            type="primary"
                            size="small"
                            icon={<RollbackOutlined />}
                            loading={restoringId === selectedVersion.id}
                            disabled={restoreDisabled || restoringId !== null}
                          >
                            恢复此版本
                          </Button>
                        </Popconfirm>
                      )}
                    </div>
                  </div>
                  <div className="version-html-preview">
                    <VersionPreview
                      versionId={selectedVersion.id}
                      versionNumber={selectedVersion.version_number}
                      html={selectedVersion.html}
                    />
                  </div>
                </>
              ) : (
                <Empty description="选择一个版本以查看 HTML 快照" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </section>
          </div>
        </div>
      </Drawer>
      <VersionCopyModal
        version={copyVersion}
        defaults={copyDefaults}
        copying={copyingId !== null}
        onCancel={() => !copyingId && setCopyVersion(null)}
        onCreate={createCopy}
      />
      <VersionComparisonModal
        open={comparisonOpen}
        versions={versions}
        initialLeftId={comparisonInitialIds.left}
        initialRightId={comparisonInitialIds.right}
        onClose={() => setComparisonOpen(false)}
        loadVersion={loadVersionDetail}
      />
    </>
  )
}
