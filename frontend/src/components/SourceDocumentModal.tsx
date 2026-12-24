import { checkWordExpansion } from '../imports/wordArchiveLimits'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Grid, Modal, Segmented, Space, Spin, Typography } from 'antd'
import { DownloadOutlined, ExportOutlined } from '@ant-design/icons'
import { FriendlyErrorAlert } from './FriendlyErrorAlert'
import { documentsApi } from '../api/documents'
import type { DocumentSourceAccess } from '../api/documents'
import { ApiError } from '../api/client'
import { appMessage } from '../theme/appFeedback'
import { ARTICLE_RENDER_CSS, ARTICLE_RENDER_ROOT_CLASS } from '../utils/articleFrame'
import { frameDocumentWithNewWindowLinks, SANDBOX_ALLOW_NEW_WINDOW } from '../utils/frameLinks'

const { Text } = Typography

interface SourceDocumentModalProps {
  documentId: number
  currentHtml: string
  hasUnsavedChanges?: boolean
  open: boolean
  onClose: () => void
}

const sourceAccessCache = new Map<number, { access: DocumentSourceAccess; fetchedAt: number }>()

function htmlPreviewDocument(html: string): string {
  const content = html.trim()
  if (!content) {
    return '<!doctype html><html><body><p style="color:#667085;text-align:center;margin-top:48px;">当前排版稿没有内容</p></body></html>'
  }
  if (/^\s*(?:<!doctype|<html[\s>])/i.test(content)) return frameDocumentWithNewWindowLinks(content)
  return frameDocumentWithNewWindowLinks(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;background:#fff;}${ARTICLE_RENDER_CSS}</style></head><body class="${ARTICLE_RENDER_ROOT_CLASS}">${content}</body></html>`,
  )
}

function DocxSourcePreview({ source }: { source: DocumentSourceAccess }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const host = hostRef.current
    if (!host) return undefined
    host.replaceChildren()
    setError('')
    setLoading(true)

    void (async () => {
      try {
        const response = await fetch(source.url)
        if (!response.ok) throw new Error('无法读取 Word 原文件')
        const blob = await response.blob()
        if (blob.size > 50 * 1024 * 1024) throw new Error('Word 文件超过 50 MiB 限制')
        await checkWordExpansion(await blob.arrayBuffer())
        const { renderAsync } = await import('docx-preview')
        if (!active || !hostRef.current) return
        host.replaceChildren()
        await renderAsync(blob, hostRef.current, hostRef.current, {
          renderAltChunks: false,
          inWrapper: true,
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
          ignoreLastRenderedPageBreak: false,
        })
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Word 原文件预览失败')
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
      host.replaceChildren()
    }
  }, [source.url])

  return (
    <div className="source-original-scroll">
      {loading && <div className="import-preview-loading"><Spin description="正在渲染 Word 原文件…" /></div>}
      {error && <FriendlyErrorAlert error={error} context="storage" title="原文预览加载失败" />}
      <div ref={hostRef} className={loading || error ? 'source-docx-render is-hidden' : 'source-docx-render'} />
    </div>
  )
}

function MarkdownSourcePreview({ source }: { source: DocumentSourceAccess }) {
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setContent('')
    setError('')
    setLoading(true)
    void fetch(source.url)
      .then(async (response) => {
        if (!response.ok) throw new Error('无法读取 Markdown 原文件')
        return response.text()
      })
      .then((text) => {
        if (active) setContent(text)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Markdown 原文件预览失败')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [source.url])

  if (loading) return <div className="import-preview-loading"><Spin description="正在加载 Markdown 原文件…" /></div>
  if (error) return <FriendlyErrorAlert error={error} context="storage" title="原文预览加载失败" />
  return <pre className="source-markdown-code"><code>{content}</code></pre>
}

function PdfSourcePreview({ source }: { source: DocumentSourceAccess }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--app-border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
        <Text type="secondary">{loaded ? 'PDF 内联预览' : '正在加载 PDF 预览…'}</Text>
        <Button size="small" type="link" icon={<ExportOutlined />} onClick={() => window.open(source.url, '_blank', 'noopener,noreferrer')}>
          新窗口打开
        </Button>
      </div>
      <iframe
        title={`${source.filename} 原文件`}
        src={source.url}
        className="import-preview-iframe"
        style={{ flex: 1 }}
        onLoad={() => setLoaded(true)}
      />
    </div>
  )
}

function OriginalSourcePreview({ source }: { source: DocumentSourceAccess }) {
  if (source.content_type === 'application/pdf') return <PdfSourcePreview source={source} />
  if (source.content_type === 'text/markdown') return <MarkdownSourcePreview source={source} />
  return <DocxSourcePreview source={source} />
}

export default function SourceDocumentModal({ documentId, currentHtml, hasUnsavedChanges, open, onClose }: SourceDocumentModalProps) {
  const screens = Grid.useBreakpoint()
  const isCompact = !screens.lg
  const [compactTab, setCompactTab] = useState<'source' | 'draft'>('source')
  const [source, setSource] = useState<DocumentSourceAccess | null>(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const draftPreview = useMemo(() => htmlPreviewDocument(currentHtml), [currentHtml])

  useEffect(() => {
    let active = true
    if (!open) return undefined
    const cached = sourceAccessCache.get(documentId)
    const ttlMs = ((cached?.access.expires_in_seconds ?? 300) - 30) * 1000
    if (cached && Date.now() - cached.fetchedAt < Math.max(30_000, ttlMs)) {
      setSource(cached.access)
      setError('')
      setLoading(false)
      return undefined
    }
    setLoading(true)
    setError('')
    setSource(null)
    void documentsApi.sourceAccess(documentId)
      .then((access) => {
        if (!active) return
        sourceAccessCache.set(documentId, { access, fetchedAt: Date.now() })
        setSource(access)
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? String(err.detail) : err instanceof Error ? err.message : '加载原文件失败')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [documentId, open])

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const fresh = await documentsApi.sourceAccess(documentId)
      sourceAccessCache.set(documentId, { access: fresh, fetchedAt: Date.now() })
      setSource(fresh)
      window.open(fresh.url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      appMessage.error(err instanceof ApiError ? String(err.detail) : '获取下载链接失败')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Modal
      title={source?.filename ? `原文校审 - ${source.filename}` : '原文校审'}
      open={open}
      onCancel={onClose}
      width="min(1440px, calc(100vw - 32px))"
      className="source-document-modal"
      footer={source && (
        <Space>
          <Button icon={<DownloadOutlined />} loading={downloading} onClick={() => void handleDownload()}>
            下载原文件
          </Button>
          <Button onClick={onClose}>关闭</Button>
        </Space>
      )}
    >
      {isCompact && (
        <div style={{ marginBottom: 10 }}>
          <Segmented
            block
            value={compactTab}
            onChange={(val) => setCompactTab(val as 'source' | 'draft')}
            options={[
              { label: '原文件', value: 'source' },
              { label: '当前排版稿', value: 'draft' },
            ]}
          />
        </div>
      )}
      <div className="source-comparison-layout source-document-split">
        {(!isCompact || compactTab === 'source') && (
          <section className="source-comparison-pane" aria-label="原文件">
            <div className="source-comparison-heading">
              <strong>原文件</strong>
              {source && <Text type="secondary">{source.filename}</Text>}
            </div>
            <div className="source-comparison-content">
              {loading ? (
                <div className="import-preview-loading"><Spin description="正在加载原文件…" /></div>
              ) : error ? (
                <FriendlyErrorAlert error={error} context="storage" title="原文预览加载失败" />
              ) : source ? (
                <OriginalSourcePreview source={source} />
              ) : null}
            </div>
          </section>
        )}
        {(!isCompact || compactTab === 'draft') && (
          <section className="source-comparison-pane" aria-label="当前排版稿">
            <div className="source-comparison-heading">
              <strong>当前排版稿</strong>
              <Text type="secondary">
                {hasUnsavedChanges === false ? '已与云端同步' : hasUnsavedChanges === true ? '包含未保存修改' : '实时预览'}
              </Text>
            </div>
            <div className="source-comparison-content">
              <iframe title="当前排版稿" className="import-preview-iframe" sandbox={SANDBOX_ALLOW_NEW_WINDOW} srcDoc={draftPreview} />
            </div>
          </section>
        )}
      </div>
    </Modal>
  )
}
