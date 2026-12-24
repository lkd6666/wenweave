import { useAuthStore } from '../store/authStore'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, FloatButton, Modal, Space, Tag, Tooltip, Typography } from 'antd'
import { BellOutlined, ExportOutlined, LeftOutlined, MinusOutlined, RightOutlined } from '@ant-design/icons'
import { useLocation, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { cancelChatRun, chatApi } from '../api/chat'
import { streamPendingChatUserQuestions } from '../api/chatUserQuestions'
import { appMessage } from '../theme/appFeedback'
import type { PendingChatUserQuestion } from '../types'
import { shouldShowGlobalQuestionModal } from '../utils/chatQuestionNotifications'
import UserQuestionPanel, { questionDeadlineMs } from './UserQuestionPanel'
import type { UserQuestionAnswer } from './UserQuestionPanel'

const USER_QUESTION_ACTIVITY_THROTTLE_MS = 10_000

function createClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `question-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function reconnectDelay(attempt: number, signal: AbortSignal): Promise<void> {
  const delay = Math.min(5_000, 500 * 2 ** Math.min(4, Math.max(0, attempt - 1)))
  return new Promise((resolve, reject) => {
    const cleanup = () => signal.removeEventListener('abort', abort)
    const finish = () => {
      cleanup()
      resolve()
    }
    const timer = window.setTimeout(finish, delay)
    const abort = () => {
      window.clearTimeout(timer)
      cleanup()
      reject(new DOMException('提醒连接已关闭', 'AbortError'))
    }
    if (signal.aborted) {
      abort()
      return
    }
    signal.addEventListener('abort', abort, { once: true })
  })
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? String(error.detail) : fallback
}

function formatRemaining(timeoutAt: string | null | undefined, now: number): string | null {
  const deadline = questionDeadlineMs(timeoutAt)
  if (!Number.isFinite(deadline)) return null
  const remaining = Math.max(0, Math.ceil((deadline - now) / 1000))
  const m = Math.floor(remaining / 60)
  const s = remaining % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

interface GlobalUserQuestionNotificationsProps {
  systemName: string
  iconUrl: string
}

export default function GlobalUserQuestionNotifications({
  systemName,
  iconUrl,
}: GlobalUserQuestionNotificationsProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [questions, setQuestions] = useState<PendingChatUserQuestion[]>([])
  const [visibilityState, setVisibilityState] = useState<DocumentVisibilityState>(() => document.visibilityState)
  const [submittingQuestionId, setSubmittingQuestionId] = useState<string | null>(null)
  const [minimizedQuestionIds, setMinimizedQuestionIds] = useState<Set<string>>(() => new Set())
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const answerRequestRef = useRef<{
    questionId: string
    answerKey: string
    clientRequestId: string
  } | null>(null)
  const activityRef = useRef<{ questionId: string; lastSentAt: number } | null>(null)
  const reconcilingQuestionIdsRef = useRef(new Set<string>())
  const notifiedQuestionIdsRef = useRef(new Set<string>())
  const nativeNotificationsRef = useRef(new Map<string, Notification>())

  useEffect(() => {
    const updateVisibility = () => setVisibilityState(document.visibilityState)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => document.removeEventListener('visibilitychange', updateVisibility)
  }, [])

  const visibilityStateFallback = typeof BroadcastChannel === 'undefined' || !navigator.locks ? visibilityState : 'visible'
  const userId = useAuthStore((state) => state.user?.id)
  useEffect(() => {
    if (userId === undefined) return
    const controller = new AbortController()
    const { signal } = controller
    let snapshot: PendingChatUserQuestion[] | undefined
    const channel = typeof BroadcastChannel !== 'undefined' && navigator.locks
      ? new BroadcastChannel(`pending-chat-questions-${userId}`) : null
    const stream = async () => {
      let attempt = 0
      while (!signal.aborted) {
        try {
          for await (const items of streamPendingChatUserQuestions(signal)) {
            if (signal.aborted) return
            attempt = 0
            snapshot = items
            setQuestions(items)
            channel?.postMessage(items)
          }
        } catch (error) {
          if (signal.aborted || (error instanceof ApiError && [401, 403].includes(error.status))) return
        }
        try {
          await reconnectDelay(++attempt, signal)
        } catch {
          return
        }
      }
    }
    if (channel) {
      channel.onmessage = ({ data }) => {
        if (data === 'snapshot') {
          if (snapshot) channel.postMessage(snapshot)
        } else if (Array.isArray(data)) {
          setQuestions(data)
        }
      }
      channel.postMessage('snapshot')
      void navigator.locks.request(channel.name, { signal }, stream).catch(() => undefined)
    } else if (visibilityStateFallback === 'visible') {
      void stream()
    }
    return () => {
      controller.abort()
      channel?.close()
    }
  }, [userId, visibilityStateFallback])

  useEffect(() => {
    const pendingIds = new Set(questions.map((item) => item.question.id))
    nativeNotificationsRef.current.forEach((notification, questionId) => {
      if (pendingIds.has(questionId)) return
      notification.close()
      nativeNotificationsRef.current.delete(questionId)
    })

    if (visibilityState === 'visible' || typeof window.Notification === 'undefined') return
    if (window.Notification.permission !== 'granted') return
    questions.forEach((item) => {
      const questionId = item.question.id
      if (notifiedQuestionIdsRef.current.has(questionId)) return
      notifiedQuestionIdsRef.current.add(questionId)
      try {
        const notification = new window.Notification(`${systemName}：排版任务需要确认`, {
          body: `《${item.document_title}》需要确认排版偏好`,
          icon: iconUrl,
          tag: `chat-user-question-${questionId}`,
          requireInteraction: true,
        })
        nativeNotificationsRef.current.set(questionId, notification)
        notification.onclick = () => {
          window.focus()
          navigate(`/editor/${item.document_id}`)
          notification.close()
        }
        notification.onclose = () => {
          if (nativeNotificationsRef.current.get(questionId) === notification) {
            nativeNotificationsRef.current.delete(questionId)
          }
        }
      } catch {
        // Browser policy failures fall back to the in-app banner when the page is visible again.
      }
    })
  }, [iconUrl, navigate, questions, systemName, visibilityState])

  useEffect(() => () => {
    nativeNotificationsRef.current.forEach((notification) => notification.close())
    nativeNotificationsRef.current.clear()
  }, [])

  const visibleQuestions = useMemo(() => questions.filter((item) => (
    shouldShowGlobalQuestionModal(location.pathname, visibilityState, item.document_id)
  )), [location.pathname, questions, visibilityState])

  useEffect(() => {
    if (visibleQuestions.length === 0) return
    const timer = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(timer)
  }, [visibleQuestions.length])

  const activeVisibleQuestions = useMemo(() => visibleQuestions.filter((item) => (
    !minimizedQuestionIds.has(item.question.id)
  )), [minimizedQuestionIds, visibleQuestions])
  const minimizedVisibleQuestions = useMemo(() => visibleQuestions.filter((item) => (
    minimizedQuestionIds.has(item.question.id)
  )), [minimizedQuestionIds, visibleQuestions])

  const clampedIndex = activeVisibleQuestions.length > 0
    ? Math.min(activeIndex, activeVisibleQuestions.length - 1)
    : 0
  const currentQuestion = activeVisibleQuestions[clampedIndex] ?? null
  const expandedQuestion = expandedQuestionId
    ? visibleQuestions.find((item) => item.question.id === expandedQuestionId) ?? null
    : null

  useEffect(() => {
    const pendingIds = new Set(questions.map((item) => item.question.id))
    setMinimizedQuestionIds((previous) => {
      const activeIds = new Set([...previous].filter((questionId) => pendingIds.has(questionId)))
      return activeIds.size === previous.size ? previous : activeIds
    })
    setExpandedQuestionId((current) => (current && pendingIds.has(current) ? current : null))
  }, [questions])

  const removeQuestion = useCallback((questionId: string) => {
    setQuestions((items) => items.filter((item) => item.question.id !== questionId))
  }, [])

  const reconcileQuestion = useCallback(async (item: PendingChatUserQuestion) => {
    const questionId = item.question.id
    if (reconcilingQuestionIdsRef.current.has(questionId)) return
    reconcilingQuestionIdsRef.current.add(questionId)
    try {
      const run = await chatApi.getRun(item.document_id, item.question.run_id)
      if (run.status === 'waiting_for_input' && run.user_question) {
        setQuestions((items) => items.map((candidate) => candidate.question.id === questionId
          ? {
              ...candidate,
              session_id: run.session_id,
              question: run.user_question!,
            }
          : candidate,
        ))
      } else {
        removeQuestion(questionId)
      }
    } catch {
      // The durable SSE snapshot will retry reconciliation without hiding a possibly valid question.
    } finally {
      reconcilingQuestionIdsRef.current.delete(questionId)
    }
  }, [removeQuestion])

  const answerQuestion = useCallback(async (item: PendingChatUserQuestion, answer: UserQuestionAnswer) => {
    const questionId = item.question.id
    if (submittingQuestionId) return
    const answerKey = JSON.stringify(answer)
    const previousRequest = answerRequestRef.current
    const clientRequestId = previousRequest?.questionId === questionId && previousRequest.answerKey === answerKey
      ? previousRequest.clientRequestId
      : createClientRequestId()
    answerRequestRef.current = { questionId, answerKey, clientRequestId }
    setSubmittingQuestionId(questionId)
    try {
      await chatApi.answerUserQuestion(
        item.document_id,
        item.question.run_id,
        questionId,
        answer,
        clientRequestId,
      )
      removeQuestion(questionId)
      setExpandedQuestionId(null)
      appMessage.success('排版偏好已提交，任务将继续执行')
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        await reconcileQuestion(item)
      } else {
        appMessage.error(errorMessage(error, '提交排版偏好失败'))
      }
    } finally {
      setSubmittingQuestionId(null)
    }
  }, [reconcileQuestion, removeQuestion, submittingQuestionId])

  const recordActivity = useCallback((item: PendingChatUserQuestion) => {
    if (submittingQuestionId) return
    const nowMs = Date.now()
    const previous = activityRef.current
    if (previous?.questionId === item.question.id && nowMs - previous.lastSentAt < USER_QUESTION_ACTIVITY_THROTTLE_MS) return
    activityRef.current = { questionId: item.question.id, lastSentAt: nowMs }
    void chatApi.recordUserQuestionActivity(item.document_id, item.question.run_id, item.question.id)
      .catch(() => reconcileQuestion(item))
  }, [reconcileQuestion, submittingQuestionId])

  const stopQuestionRun = useCallback(async (item: PendingChatUserQuestion) => {
    const questionId = item.question.id
    if (submittingQuestionId) return
    setSubmittingQuestionId(questionId)
    try {
      await cancelChatRun(item.document_id, item.question.run_id)
      removeQuestion(questionId)
      setExpandedQuestionId(null)
      appMessage.success('本轮排版任务已停止')
    } catch (error) {
      await reconcileQuestion(item)
      appMessage.error(errorMessage(error, '停止排版任务失败'))
    } finally {
      setSubmittingQuestionId(null)
    }
  }, [reconcileQuestion, removeQuestion, submittingQuestionId])

  const minimizeQuestions = () => {
    setExpandedQuestionId(null)
    setMinimizedQuestionIds((previous) => {
      const next = new Set(previous)
      visibleQuestions.forEach((item) => next.add(item.question.id))
      return next
    })
  }

  const restoreQuestions = () => {
    setMinimizedQuestionIds((previous) => {
      const next = new Set(previous)
      visibleQuestions.forEach((item) => next.delete(item.question.id))
      return next
    })
  }

  const openDocument = (item: PendingChatUserQuestion) => {
    setExpandedQuestionId(null)
    navigate(`/editor/${item.document_id}`)
  }

  const bannerRemaining = currentQuestion ? formatRemaining(currentQuestion.question.timeout_at, now) : null
  const earliestMinimizedRemaining = minimizedVisibleQuestions
    .map((item) => formatRemaining(item.question.timeout_at, now))
    .find(Boolean)

  return (
    <>
      {currentQuestion && !expandedQuestion && (
        <aside className="global-question-banner" role="region" aria-label="后台排版确认提醒">
          <div className="global-question-banner-head">
            <Space size={6} style={{ minWidth: 0 }}>
              <Tag color="processing" style={{ marginInlineEnd: 0 }}>需要确认</Tag>
              {activeVisibleQuestions.length > 1 && (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {clampedIndex + 1}/{activeVisibleQuestions.length}
                </Typography.Text>
              )}
              {bannerRemaining && (
                <Typography.Text type="warning" style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
                  {bannerRemaining}
                </Typography.Text>
              )}
            </Space>
            <Space size={2}>
              {activeVisibleQuestions.length > 1 && (
                <>
                  <Button
                    type="text"
                    size="small"
                    aria-label="上一个待确认"
                    icon={<LeftOutlined />}
                    onClick={() => setActiveIndex((idx) => (idx - 1 + activeVisibleQuestions.length) % activeVisibleQuestions.length)}
                  />
                  <Button
                    type="text"
                    size="small"
                    aria-label="下一个待确认"
                    icon={<RightOutlined />}
                    onClick={() => setActiveIndex((idx) => (idx + 1) % activeVisibleQuestions.length)}
                  />
                </>
              )}
              <Tooltip title="暂时收起">
                <Button
                  type="text"
                  size="small"
                  aria-label="暂时收起待确认提醒"
                  icon={<MinusOutlined />}
                  onClick={minimizeQuestions}
                />
              </Tooltip>
            </Space>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <Typography.Text strong ellipsis={{ tooltip: currentQuestion.document_title }}>
              《{currentQuestion.document_title}》
            </Typography.Text>
            <Typography.Paragraph type="secondary" style={{ fontSize: 13, marginBottom: 0 }} ellipsis={{ rows: 2 }}>
              {currentQuestion.question.question}
            </Typography.Paragraph>
          </div>
          <div className="global-question-banner-actions">
            <Button size="small" icon={<ExportOutlined />} onClick={() => openDocument(currentQuestion)}>
              前往该文档
            </Button>
            <Space size={6}>
              <Button size="small" type="primary" onClick={() => setExpandedQuestionId(currentQuestion.question.id)}>
                立即回复
              </Button>
            </Space>
          </div>
        </aside>
      )}

      <Modal
        title={(
          <div className="global-user-question-modal-title">
            <span>
              {expandedQuestion
                ? `${expandedQuestion.document_title} · 排版助手需要确认${visibleQuestions.length > 1 ? `（${visibleQuestions.findIndex((i) => i.question.id === expandedQuestion.question.id) + 1}/${visibleQuestions.length}）` : ''}`
                : '排版助手需要确认'}
            </span>
            <Space size={4}>
              {expandedQuestion && (
                <Button
                  type="link"
                  size="small"
                  icon={<ExportOutlined />}
                  onClick={() => openDocument(expandedQuestion)}
                >
                  前往该文档
                </Button>
              )}
              <Tooltip title="收起为提醒卡片">
                <Button
                  type="text"
                  size="small"
                  shape="circle"
                  aria-label="收起待确认弹窗"
                  icon={<MinusOutlined />}
                  onClick={() => setExpandedQuestionId(null)}
                />
              </Tooltip>
            </Space>
          </div>
        )}
        open={expandedQuestion !== null}
        footer={null}
        closable={false}
        maskClosable
        keyboard
        onCancel={() => setExpandedQuestionId(null)}
        width={640}
        destroyOnHidden
        className="global-user-question-modal"
      >
        {expandedQuestion && (
          <UserQuestionPanel
            key={expandedQuestion.question.id}
            question={expandedQuestion.question}
            submitting={submittingQuestionId === expandedQuestion.question.id}
            onAnswer={(answer) => { void answerQuestion(expandedQuestion, answer) }}
            onActivity={() => recordActivity(expandedQuestion)}
            onTimeoutElapsed={() => { void reconcileQuestion(expandedQuestion) }}
            onStop={() => { void stopQuestionRun(expandedQuestion) }}
          />
        )}
      </Modal>

      {minimizedVisibleQuestions.length > 0 && (
        <FloatButton
          className="global-user-question-float"
          icon={<BellOutlined />}
          badge={{ count: minimizedVisibleQuestions.length }}
          tooltip={earliestMinimizedRemaining
            ? `恢复待确认提醒（剩余 ${earliestMinimizedRemaining}）`
            : '恢复待确认提醒'}
          aria-label={`恢复待确认提醒，共 ${minimizedVisibleQuestions.length} 项`}
          onClick={restoreQuestions}
        />
      )}
    </>
  )
}
