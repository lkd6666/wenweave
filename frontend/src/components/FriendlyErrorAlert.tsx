import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Alert, Tag, message } from 'antd'
import { CheckOutlined, CopyOutlined, DownOutlined, UpOutlined } from '@ant-design/icons'
import { formatUserError } from '../utils/userError'
import type { ErrorContextKind, FormattedUserError } from '../utils/userError'

interface FriendlyErrorDetailsProps {
  rawDetail: string | null | undefined
  defaultExpanded?: boolean
  compact?: boolean
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand below for insecure contexts / older WebViews.
  }
  try {
    if (typeof document === 'undefined') return false
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}

export function FriendlyErrorDetails({
  rawDetail,
  defaultExpanded = false,
  compact = false,
}: FriendlyErrorDetailsProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setExpanded(defaultExpanded)
    setCopied(false)
  }, [rawDetail, defaultExpanded])

  const trimmed = rawDetail?.trim()
  if (!trimmed) return null

  const handleCopy = async () => {
    const ok = await copyText(trimmed)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } else {
      message.warning('复制失败，请手动选中具体错误内容复制')
    }
  }

  return (
    <div className={`friendly-error-details${compact ? ' is-compact' : ''}`}>
      <div className="friendly-error-details-actions">
        <button
          type="button"
          className="friendly-error-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? <UpOutlined /> : <DownOutlined />}
          <span>{expanded ? '收起具体错误' : '展开具体错误'}</span>
        </button>
        {expanded && (
          <button
            type="button"
            className="friendly-error-copy"
            onClick={() => void handleCopy()}
          >
            {copied ? <CheckOutlined /> : <CopyOutlined />}
            <span>{copied ? '已复制' : '复制错误'}</span>
          </button>
        )}
      </div>
      {expanded && (
        <pre className="friendly-error-raw" tabIndex={0}>{trimmed}</pre>
      )}
    </div>
  )
}

interface FriendlyErrorAlertProps {
  error: unknown
  context?: ErrorContextKind
  title?: string
  fallbackSummary?: string
  action?: ReactNode
  className?: string
  style?: CSSProperties
  compact?: boolean
  showSwitchHintTag?: boolean
}

export function FriendlyErrorAlert({
  error,
  context = 'general',
  title,
  fallbackSummary,
  action,
  className,
  style,
  compact = false,
  showSwitchHintTag = true,
}: FriendlyErrorAlertProps) {
  const formatted: FormattedUserError = formatUserError(error, {
    context,
    fallbackTitle: title,
    fallbackSummary,
  })
  const showDistinctTitle = formatted.title !== formatted.summary

  if (compact) {
    return (
      <div className={`friendly-error-inline${className ? ` ${className}` : ''}`} style={style} role="alert">
        <div className="friendly-error-inline-head">
          {showDistinctTitle && <strong>{formatted.title}</strong>}
          {showSwitchHintTag && formatted.suggestSwitchModel && (
            <Tag color="orange" className="friendly-error-switch-tag">建议更换模型或供应商</Tag>
          )}
        </div>
        <div className="friendly-error-summary">{formatted.summary}</div>
        <FriendlyErrorDetails rawDetail={formatted.rawDetail} compact />
      </div>
    )
  }

  return (
    <Alert
      type="error"
      showIcon
      className={`friendly-error-alert${className ? ` ${className}` : ''}`}
      style={style}
      action={action}
      message={(
        <span className="friendly-error-heading">
          <span>{showDistinctTitle ? formatted.title : formatted.summary}</span>
          {showSwitchHintTag && formatted.suggestSwitchModel && (
            <Tag color="orange" className="friendly-error-switch-tag">建议更换模型或供应商</Tag>
          )}
        </span>
      )}
      description={(
        showDistinctTitle || formatted.rawDetail ? (
          <div className="friendly-error-body">
            {showDistinctTitle && <div className="friendly-error-summary">{formatted.summary}</div>}
            <FriendlyErrorDetails rawDetail={formatted.rawDetail} />
          </div>
        ) : undefined
      )}
    />
  )
}
