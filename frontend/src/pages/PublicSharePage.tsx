import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { formatBeijingTime } from '../utils/beijingTime'
import { Button, Space, Spin, Tooltip } from 'antd'
import {
  ClockCircleOutlined,
  CloudServerOutlined,
  CopyOutlined,
  FileUnknownOutlined,
  LinkOutlined,
  MoonOutlined,
  ReloadOutlined,
  SunOutlined,
} from '@ant-design/icons'
import { useParams } from 'react-router'
import { publicSharesApi, PublicShareError, type PublicDocumentShare } from '../api/publicShares'
import { appMessage } from '../theme/appFeedback'
import { AppThemeContext } from '../theme/appTheme'
import { frameDocumentWithNewWindowLinks, SANDBOX_ALLOW_NEW_WINDOW } from '../utils/frameLinks'
import {
  ARTICLE_RENDER_CSS,
  ARTICLE_RENDER_ROOT_CLASS,
  ARTICLE_RENDER_VIEWPORT,
  PUBLIC_SHARE_VIEWPORT,
} from '../utils/articleFrame'
import { buildDarkModePreviewDocument, DARK_MODE_PREVIEW_SANDBOX } from '../utils/darkModePreview'

const POLL_INTERVAL_MS = 15_000
const ASSET_REFRESH_MARGIN_MS = 30_000

interface CoverCrop {
  x: number
  y: number
  width: number
  height: number
}

type PublicShareErrorKind = 'expired' | 'missing' | 'unavailable'

interface PublicShareLoadError {
  kind: PublicShareErrorKind
  message: string
}

function formatExpiry(value: string): string {
  return formatBeijingTime(value)
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

function parseCoverCrop(value: string): CoverCrop | null {
  const [x1, y1, x2, y2] = value.split('_').map(Number)
  if (![x1, y1, x2, y2].every(Number.isFinite) || x1 < 0 || y1 < 0 || x2 > 1 || y2 > 1 || x1 >= x2 || y1 >= y2) {
    return null
  }
  return {
    x: x1 * 100,
    y: y1 * 100,
    width: (x2 - x1) * 100,
    height: (y2 - y1) * 100,
  }
}

function coverCropMarkup(source: string, title: string, crop: CoverCrop | null, aspect: number, label: string): string {
  const imageStyle = crop
    ? `width:${10000 / crop.width}%;max-width:none;transform:translate(${-crop.x}%,${-crop.y}%);transform-origin:top left;`
    : ''
  const imageClass = crop ? ' is-cropped' : ''
  return `<figure class="share-cover" data-no-dark="1"><div class="share-cover-frame" style="aspect-ratio:${aspect}" data-no-dark="1"><img class="${imageClass.trim()}" src="${escapeHtml(source)}" alt="${title} ${label} 封面" referrerpolicy="no-referrer" style="${imageStyle}" data-no-dark="1"></div><figcaption data-no-dark="1">${label}</figcaption></figure>`
}

async function copyHtmlForWeChat(html: string): Promise<'copied' | 'empty' | 'failed'> {
  const trimmed = html.trim()
  if (!trimmed) return 'empty'

  const plainContainer = document.createElement('div')
  plainContainer.innerHTML = trimmed
  const plainText = plainContainer.textContent?.trim() ?? ''

  try {
    if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([trimmed], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        }),
      ])
      return 'copied'
    }
  } catch {
    // Fall back to DOM selection copy when ClipboardItem write is unavailable or denied.
  }

  const selection = window.getSelection()
  if (selection && document.body) {
    const previousRanges = Array.from(
      { length: selection.rangeCount },
      (_, index) => selection.getRangeAt(index).cloneRange(),
    )
    const copyContainer = document.createElement('div')
    copyContainer.contentEditable = 'true'
    copyContainer.tabIndex = -1
    copyContainer.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;'
    copyContainer.innerHTML = trimmed

    let copied = false
    try {
      document.body.append(copyContainer)
      copyContainer.focus({ preventScroll: true })
      const range = document.createRange()
      range.selectNodeContents(copyContainer)
      selection.removeAllRanges()
      selection.addRange(range)
      copied = document.execCommand('copy')
    } catch {
      copied = false
    } finally {
      copyContainer.remove()
      selection.removeAllRanges()
      for (const range of previousRanges) {
        if (range.commonAncestorContainer.isConnected) selection.addRange(range)
      }
    }
    if (copied) return 'copied'
  }

  try {
    if (navigator.clipboard?.writeText && plainText) {
      await navigator.clipboard.writeText(plainText)
      return 'copied'
    }
  } catch {
    // Ignore and report failure below.
  }

  return 'failed'
}

export default function PublicSharePage() {
  const { token = '' } = useParams()
  const themeContext = useContext(AppThemeContext)
  const [share, setShare] = useState<PublicDocumentShare | null>(null)
  const [pendingUpdate, setPendingUpdate] = useState<PublicDocumentShare | null>(null)
  const [error, setError] = useState<PublicShareLoadError | null>(null)
  const [loading, setLoading] = useState(true)
  const [copyingHtml, setCopyingHtml] = useState(false)
  const [readingDark, setReadingDark] = useState(() => themeContext?.resolvedTheme === 'dark')
  const revisionRef = useRef('')
  const pendingRevisionRef = useRef('')
  const assetRefreshAtRef = useRef(0)
  const refreshInFlightRef = useRef(false)

  const loadContent = useCallback(async (mode: 'initial' | 'background' = 'initial') => {
    if (!token || refreshInFlightRef.current) return
    refreshInFlightRef.current = true
    try {
      const next = await publicSharesApi.get(token)
      if (mode === 'background' && revisionRef.current && next.revision !== revisionRef.current) {
        pendingRevisionRef.current = next.revision
        setPendingUpdate(next)
        return
      }
      revisionRef.current = next.revision
      pendingRevisionRef.current = ''
      assetRefreshAtRef.current = new Date(next.asset_refresh_at).getTime()
      setShare(next)
      setPendingUpdate(null)
      setError(null)
      document.title = next.title
    } catch (err) {
      if (err instanceof PublicShareError && err.status === 410) setError({ kind: 'expired', message: '此分享链接已失效' })
      else if (err instanceof PublicShareError && err.status === 404) setError({ kind: 'missing', message: '分享链接不存在' })
      else if (!revisionRef.current) setError({ kind: 'unavailable', message: '暂时无法加载分享内容' })
    } finally {
      refreshInFlightRef.current = false
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    setLoading(true)
    setError(null)
    setPendingUpdate(null)
    revisionRef.current = ''
    pendingRevisionRef.current = ''
    assetRefreshAtRef.current = 0
    void loadContent('initial')
  }, [loadContent])

  useEffect(() => {
    const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'))
    const previousName = robots.getAttribute('name')
    const previousContent = robots.getAttribute('content')
    robots.setAttribute('name', 'robots')
    robots.setAttribute('content', 'noindex,nofollow,nosnippet')
    return () => {
      if (previousName === null) robots.removeAttribute('name')
      else robots.setAttribute('name', previousName)
      if (previousContent === null) robots.removeAttribute('content')
      else robots.setAttribute('content', previousContent)
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const body = document.body
    root.classList.add('public-share-root')
    body.classList.add('public-share-body')
    return () => {
      root.classList.remove('public-share-root')
      body.classList.remove('public-share-body')
    }
  }, [])

  useEffect(() => {
    if (!token || error) return
    let disposed = false
    let checking = false
    const checkForChanges = async () => {
      if (disposed || checking || document.visibilityState !== 'visible' || refreshInFlightRef.current) return
      checking = true
      try {
        const latest = await publicSharesApi.revision(token)
        if (disposed) return
        const hasNewRevision = latest.revision !== revisionRef.current && latest.revision !== pendingRevisionRef.current
        const needsAssetRefresh = Date.now() >= assetRefreshAtRef.current - ASSET_REFRESH_MARGIN_MS
        if (hasNewRevision || needsAssetRefresh) {
          await loadContent('background')
        }
      } catch (err) {
        if (disposed) return
        if (err instanceof PublicShareError && (err.status === 404 || err.status === 410)) {
          setError(
            err.status === 410
              ? { kind: 'expired', message: '此分享链接已失效' }
              : { kind: 'missing', message: '分享链接不存在' },
          )
        }
      } finally {
        checking = false
      }
    }
    const checkVisibleShare = () => void checkForChanges()
    const timer = window.setInterval(() => void checkForChanges(), POLL_INTERVAL_MS)
    document.addEventListener('visibilitychange', checkVisibleShare)
    window.addEventListener('focus', checkVisibleShare)
    return () => {
      disposed = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', checkVisibleShare)
      window.removeEventListener('focus', checkVisibleShare)
    }
  }, [error, loadContent, token])

  const applyPendingUpdate = () => {
    if (!pendingUpdate) return
    revisionRef.current = pendingUpdate.revision
    pendingRevisionRef.current = ''
    assetRefreshAtRef.current = new Date(pendingUpdate.asset_refresh_at).getTime()
    setShare(pendingUpdate)
    setPendingUpdate(null)
    document.title = pendingUpdate.title
    appMessage.success('已刷新到最新内容')
  }

  const handleRetry = () => {
    setError(null)
    setLoading(true)
    void loadContent('initial')
  }

  const handleCopyToWeChat = async () => {
    if (!share) return
    setCopyingHtml(true)
    try {
      const result = await copyHtmlForWeChat(share.html)
      if (result === 'copied') appMessage.success('已复制到剪贴板，可直接粘贴到公众号后台')
      else if (result === 'empty') appMessage.warning('当前文章正文为空')
      else appMessage.error('复制失败，请检查浏览器剪贴板权限后重试')
    } finally {
      setCopyingHtml(false)
    }
  }

  const handleCopyLink = async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      appMessage.success('分享链接已复制')
    } catch {
      window.prompt('复制分享链接', url)
    }
  }

  const srcDoc = useMemo(() => {
    const title = escapeHtml(share?.title ?? '')
    const expiry = escapeHtml(share ? formatExpiry(share.expires_at) : '')
    const cover = share?.cover_url
      ? `<section class="share-covers" aria-label="文章封面" data-no-dark="1">${coverCropMarkup(share.cover_url, title, parseCoverCrop(share.cover_crop_235_1), 2.35, '2.35 : 1')}${coverCropMarkup(share.cover_url, title, parseCoverCrop(share.cover_crop_1_1), 1, '1 : 1')}</section>`
      : ''
    const body = share?.html ?? ''

    if (readingDark) {
      const safeToken = `share${(share?.revision ?? '0').replace(/[^a-zA-Z0-9]/g, '') || '0'}`
      const darkArticleHtml = `<header class="share-header" data-no-dark="1"><h1 data-no-dark="1">${title}</h1><time data-no-dark="1">链接有效至 ${expiry}</time></header>${cover}<div class="share-content-divider" data-no-dark="1"></div><article class="share-dark-body">${body}</article>`
      const darkDoc = buildDarkModePreviewDocument({ html: darkArticleHtml, token: safeToken })
      const darkExtraCss = `
    html, body {
      overflow-x: hidden !important;
      overflow-y: auto !important;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 255, 255, 0.24) transparent;
    }
    html::-webkit-scrollbar, body::-webkit-scrollbar { width: 6px; height: 6px; }
    html::-webkit-scrollbar-thumb, body::-webkit-scrollbar-thumb { border-radius: 999px; background: rgba(255, 255, 255, 0.24); }
    html::-webkit-scrollbar-thumb:hover, body::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.4); }
    body.${ARTICLE_RENDER_ROOT_CLASS} {
      padding: 0;
      overflow-x: hidden !important;
      overflow-y: auto !important;
    }
    .share-header, .share-covers { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    .share-header { padding: 18px 20px 14px; background: #202225; }
    .share-header h1 { margin: 0; color: #f0f2f5; font-size: 22px; font-weight: 650; line-height: 1.35; }
    .share-header time { display: block; margin-top: 5px; color: #9aa4b0; font-size: 12px; line-height: 1.5; }
    .share-covers { display: grid; grid-template-columns: minmax(0, 2.35fr) minmax(92px, 1fr); gap: 12px; padding: 12px 20px 14px; background: #191919; }
    .share-cover { min-width: 0; margin: 0; }
    .share-cover-frame { position: relative; overflow: hidden; background: #26282b; }
    .share-cover-frame img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .share-cover-frame img.is-cropped { max-width: none; height: auto; object-fit: initial; }
    .share-cover figcaption { margin-top: 5px; color: #8c96a3; font-size: 11px; line-height: 1.4; }
    .share-content-divider { height: 1px; background: #2e3237; }
    .share-dark-body { padding: 16px 12px 32px; box-sizing: border-box; }
    @media (max-width: 720px) {
      .share-header { padding: 14px 16px 10px; }
      .share-header h1 { font-size: 19px; }
      .share-covers { gap: 8px; padding: 10px 16px; }
      .share-cover figcaption { margin-top: 4px; font-size: 10px; }
    }
  `
      return darkDoc
        .replace(`content="${ARTICLE_RENDER_VIEWPORT}"`, `content="${PUBLIC_SHARE_VIEWPORT}"`)
        .replace('</style>', `${darkExtraCss}</style>`)
    }

    return frameDocumentWithNewWindowLinks(`<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="${PUBLIC_SHARE_VIEWPORT}">
  <meta name="referrer" content="no-referrer">
  <style>
    html, body { margin: 0; min-height: 100%; background: #fff; scrollbar-width: thin; scrollbar-color: rgba(100, 116, 139, 0.35) transparent; }
    html::-webkit-scrollbar, body::-webkit-scrollbar { width: 6px; height: 6px; }
    html::-webkit-scrollbar-thumb, body::-webkit-scrollbar-thumb { border-radius: 999px; background: rgba(100, 116, 139, 0.35); }
    html::-webkit-scrollbar-thumb:hover, body::-webkit-scrollbar-thumb:hover { background: rgba(100, 116, 139, 0.55); }
    .share-header, .share-covers { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    .share-header { padding: 18px 20px 14px; background: #f4f6f8; }
    .share-header h1 { margin: 0; color: #15191d; font-size: 22px; font-weight: 650; line-height: 1.35; }
    .share-header time { display: block; margin-top: 5px; color: #687480; font-size: 12px; line-height: 1.5; }
    .share-covers { display: grid; grid-template-columns: minmax(0, 2.35fr) minmax(92px, 1fr); gap: 12px; padding: 0 20px 14px; background: #fff; }
    .share-cover { min-width: 0; margin: 0; }
    .share-cover-frame { position: relative; overflow: hidden; background: #eef1f4; }
    .share-cover-frame img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .share-cover-frame img.is-cropped { max-width: none; height: auto; object-fit: initial; }
    .share-cover figcaption { margin-top: 5px; color: #7a8591; font-size: 11px; line-height: 1.4; }
    .share-content-divider { height: 1px; background: #dfe4e8; }
    ${ARTICLE_RENDER_CSS}
    @media (max-width: 720px) {
      .share-header { padding: 14px 16px 10px; }
      .share-header h1 { font-size: 19px; }
      .share-covers { gap: 8px; padding: 0 16px 10px; }
      .share-cover figcaption { margin-top: 4px; font-size: 10px; }
    }
  </style>
</head>
<body><header class="share-header"><h1>${title}</h1><time>链接有效至 ${expiry}</time></header>${cover}<div class="share-content-divider"></div><article class="${ARTICLE_RENDER_ROOT_CLASS}">${body}</article></body>
</html>`)
  }, [readingDark, share])

  if (loading) {
    return <main className="public-share-status"><Spin size="large" /></main>
  }
  if (error || !share) {
    const status = error ?? { kind: 'unavailable' as const, message: '分享内容不可用' }
    const content = status.kind === 'expired'
      ? {
          Icon: ClockCircleOutlined,
          title: status.message,
          description: '该链接可能已到期、被分享者停用，或原文档已删除。',
        }
      : status.kind === 'missing'
        ? {
            Icon: FileUnknownOutlined,
            title: status.message,
            description: '请确认链接是否完整，或向分享人重新获取链接。',
          }
        : {
            Icon: CloudServerOutlined,
            title: status.message,
            description: '服务暂时无法响应，请稍后刷新页面重试。',
          }
    return (
      <main className={`public-share-status public-share-status--${status.kind}`}>
        <section className="public-share-status-content" aria-live="polite">
          <content.Icon className="public-share-status-icon" aria-hidden="true" />
          <h1>{content.title}</h1>
          <p>{content.description}</p>
          {status.kind === 'unavailable' && (
            <Button
              type="primary"
              icon={<ReloadOutlined />}
              style={{ marginTop: 16 }}
              onClick={handleRetry}
            >
              重新加载
            </Button>
          )}
        </section>
      </main>
    )
  }

  return (
    <div className="public-share-shell">
      <header className="public-share-toolbar">
        <div className="public-share-toolbar-title" title={share.title}>
          <span>{share.title}</span>
        </div>
        <Space size={8} wrap>
          <Button
            type="primary"
            size="small"
            icon={<CopyOutlined />}
            loading={copyingHtml}
            onClick={() => void handleCopyToWeChat()}
          >
            复制到公众号
          </Button>
          <Button
            size="small"
            icon={<LinkOutlined />}
            onClick={() => void handleCopyLink()}
          >
            复制链接
          </Button>
          <Tooltip title={readingDark ? '切换为日间阅读' : '切换为夜间阅读'}>
            <Button
              size="small"
              icon={readingDark ? <SunOutlined /> : <MoonOutlined />}
              aria-pressed={readingDark}
              aria-label={readingDark ? '切换为日间阅读' : '切换为夜间阅读'}
              onClick={() => setReadingDark((prev) => !prev)}
            >
              {readingDark ? '日间' : '夜间'}
            </Button>
          </Tooltip>
        </Space>
      </header>
      {pendingUpdate && (
        <div className="public-share-update-bar" role="status" aria-live="polite">
          <span>作者已更新内容</span>
          <Button
            type="link"
            size="small"
            icon={<ReloadOutlined />}
            style={{ paddingInline: 4 }}
            onClick={applyPendingUpdate}
          >
            点击刷新到最新
          </Button>
        </div>
      )}
      <main className="public-share-frame-wrap">
        <iframe
          key={readingDark ? 'dark' : 'light'}
          title={share.title}
          className="public-share-frame"
          sandbox={readingDark ? DARK_MODE_PREVIEW_SANDBOX : SANDBOX_ALLOW_NEW_WINDOW}
          referrerPolicy="no-referrer"
          srcDoc={srcDoc}
        />
      </main>
    </div>
  )
}
