import { Button, Tag } from 'antd'
import { FriendlyErrorDetails } from '../components/FriendlyErrorAlert'
import { appMessage, appModal } from '../theme/appFeedback'
import { formatUserError } from './userError'
import type { ErrorContextKind } from './userError'

export interface FriendlyErrorFeedbackOptions {
  context?: ErrorContextKind
  title?: string
  fallbackSummary?: string
  duration?: number
}

export function showFriendlyErrorModal(error: unknown, options: FriendlyErrorFeedbackOptions = {}) {
  const formatted = formatUserError(error, {
    context: options.context ?? 'general',
    fallbackTitle: options.title,
    fallbackSummary: options.fallbackSummary,
  })
  appModal.error({
    title: formatted.title,
    width: 520,
    okText: '知道了',
    content: (
      <div className="friendly-error-modal-body">
        {formatted.suggestSwitchModel && (
          <Tag color="orange" className="friendly-error-switch-tag" style={{ marginBottom: 8 }}>
            建议更换模型或供应商
          </Tag>
        )}
        <div className="friendly-error-summary">{formatted.summary}</div>
        <FriendlyErrorDetails rawDetail={formatted.rawDetail} />
      </div>
    ),
  })
}

export function showFriendlyErrorToast(error: unknown, options: FriendlyErrorFeedbackOptions = {}) {
  const formatted = formatUserError(error, {
    context: options.context ?? 'general',
    fallbackTitle: options.title,
    fallbackSummary: options.fallbackSummary,
  })
  if (!formatted.rawDetail) {
    appMessage.error(formatted.summary, options.duration ?? 4)
    return
  }
  const key = `friendly-err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  appMessage.error({
    key,
    duration: options.duration ?? 6,
    content: (
      <span className="friendly-error-toast">
        <span>{formatted.summary}</span>
        <Button
          type="link"
          size="small"
          className="friendly-error-toast-btn"
          onClick={() => {
            appMessage.destroy(key)
            showFriendlyErrorModal(error, options)
          }}
        >
          查看详情
        </Button>
      </span>
    ),
  })
}
