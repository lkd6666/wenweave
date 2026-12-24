import { useEffect, useRef, useState } from 'react'
import { Button, Modal, Space, Spin, Typography } from 'antd'
import { CopyOutlined, FileTextOutlined } from '@ant-design/icons'
import { FriendlyErrorAlert } from './FriendlyErrorAlert'
import type { ChatTextAttachmentDraft } from '../types'
import { chatTextsApi } from '../api/chatTexts'
import type { TextAttachmentPage } from '../api/chatTexts'
import { appMessage } from '../theme/appFeedback'

export default function TextAttachmentList({ items, onRemove, onRetry }: {
  items: ChatTextAttachmentDraft[]
  onRemove?: (item: ChatTextAttachmentDraft) => void
  onRetry?: (item: ChatTextAttachmentDraft) => void
}) {
  const [selected, setSelected] = useState<ChatTextAttachmentDraft | null>(null)
  const [page, setPage] = useState<TextAttachmentPage | null>(null)
  const [cursorHistory, setCursorHistory] = useState<number[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const version = useRef(0)
  useEffect(() => () => { version.current += 1 }, [])
  const selectedPresent = !selected || items.some(item => item.id === selected.id)
  useEffect(() => {
    if (!selectedPresent) {
      version.current += 1
      setSelected(null)
      setPage(null)
      setCursorHistory([])
      setError('')
    }
  }, [selectedPresent])

  const load = async (item: ChatTextAttachmentDraft, start = 0, historyUpdate: 'reset' | 'push' | 'pop' = 'reset') => {
    const token = ++version.current
    const prevStart = page?.start ?? 0
    setSelected(item)
    setLoading(true)
    setError('')
    try {
      const result = await chatTextsApi.read(item.document_id, item.id, start)
      if (token === version.current) {
        setPage(result)
        if (historyUpdate === 'reset') {
          setCursorHistory([])
        } else if (historyUpdate === 'push') {
          setCursorHistory((prev) => [...prev, prevStart])
        } else if (historyUpdate === 'pop') {
          setCursorHistory((prev) => prev.slice(0, -1))
        }
      }
    } catch (err) {
      if (token === version.current) setError(err instanceof Error ? err.message : '读取失败')
    } finally {
      if (token === version.current) setLoading(false)
    }
  }

  const handleCopySegment = async () => {
    if (!page?.content) return
    try {
      await navigator.clipboard.writeText(page.content)
      appMessage.success('当前文本片段已复制')
    } catch {
      appMessage.error('复制失败，请手动选择复制')
    }
  }

  return <>
    <div
      className="chat-text-attachments"
      aria-label="文本附件"
      style={{ display: 'grid', gap: 6, margin: '8px 0', minWidth: 0, maxHeight: 168, overflowY: 'auto' }}
    >
      {items.map(item => (
        <div
          key={item.id}
          className="text-attachment-card"
          style={{
            border: '1px solid var(--app-border, #e2e7ee)',
            background: 'var(--app-surface-subtle, #f8fafc)',
            borderRadius: 8,
            padding: '7px 10px',
            minWidth: 0,
          }}
        >
          <Space wrap size={4} style={{ maxWidth: '100%' }}>
            <FileTextOutlined />
            <Typography.Text ellipsis style={{ maxWidth: 210 }} title={item.filename}>{item.filename}</Typography.Text>
            <small className="text-attachment-chip-meta">{Math.ceil(item.size / 1024)} KB · {item.lines} 行</small>
            {item.status === 'uploading' ? <><Spin size="small" /><small>上传中</small></>
              : item.status === 'error' ? <Button size="small" onClick={() => onRetry?.(item)}>重试上传</Button>
                : <Button size="small" type="link" onClick={() => { void load(item, 0, 'reset') }}>查看文本</Button>}
            {onRemove && (
              <Button size="small" type="text" disabled={item.status === 'uploading'} onClick={() => onRemove(item)} aria-label={`移除 ${item.filename}`}>
                移除
              </Button>
            )}
          </Space>
          {item.error && <FriendlyErrorAlert error={item.error} context="import" title="附件处理失败" compact />}
        </div>
      ))}
    </div>
    <Modal
      open={Boolean(selected) && selectedPresent}
      title={selected?.filename}
      width={800}
      onCancel={() => { version.current += 1; setSelected(null); setPage(null); setCursorHistory([]) }}
      footer={(
        <Space wrap>
          <small className="text-attachment-chip-meta">只预览当前片段，模型也会按需分页读取。</small>
          <Button icon={<CopyOutlined />} disabled={loading || !page?.content} onClick={() => void handleCopySegment()}>
            复制片段
          </Button>
          {selected && (
            <Button disabled={loading || (page?.start ?? 0) === 0} onClick={() => { void load(selected, 0, 'reset') }}>
              回到开头
            </Button>
          )}
          {selected && (
            <Button
              disabled={loading || cursorHistory.length === 0}
              onClick={() => {
                const prevStart = cursorHistory[cursorHistory.length - 1]
                if (prevStart !== undefined) void load(selected, prevStart, 'pop')
              }}
            >
              上一段
            </Button>
          )}
          <Button
            type="primary"
            disabled={loading || page?.next_cursor == null}
            onClick={() => {
              if (selected && page?.next_cursor != null) void load(selected, page.next_cursor, 'push')
            }}
          >
            下一段
          </Button>
        </Space>
      )}
    >
      {error && <FriendlyErrorAlert error={error} context="import" title="附件读取失败" compact />}
      <Spin spinning={loading}>
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            maxHeight: '60vh',
            overflow: 'auto',
            minHeight: 100,
            padding: 12,
            borderRadius: 8,
            background: 'var(--app-surface-muted, #f7f8fa)',
            color: 'var(--app-text, #1f2937)',
          }}
        >
          {page?.content ?? ''}
        </pre>
      </Spin>
      {page && <small className="text-attachment-chip-meta">字符 {page.start}–{page.end} / {page.characters}</small>}
    </Modal>
  </>
}
